import { PrismaClient } from '@prisma/client';
import {
  CrearRefreshTokenData,
  IRefreshTokenRepository,
  RefreshTokenGuardado,
} from '../../application/ports/IRefreshTokenRepository';

/** Adaptador Prisma del puerto IRefreshTokenRepository (RF02). */
export class PrismaRefreshTokenRepository implements IRefreshTokenRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async crear(data: CrearRefreshTokenData): Promise<void> {
    await this.prisma.refreshToken.create({
      data: {
        id: data.id,
        usuarioId: data.usuarioId,
        tokenHash: data.tokenHash,
        expiraEn: data.expiraEn,
      },
    });
  }

  async buscarPorHash(tokenHash: string): Promise<RefreshTokenGuardado | null> {
    const fila = await this.prisma.refreshToken.findUnique({ where: { tokenHash } });
    if (!fila) return null;
    return {
      id: fila.id,
      usuarioId: fila.usuarioId,
      tokenHash: fila.tokenHash,
      expiraEn: fila.expiraEn,
      revocado: fila.revocado,
    };
  }

  async revocarPorHash(tokenHash: string): Promise<void> {
    // updateMany: no falla si el token no existe (logout idempotente) ni si ya estaba revocado.
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash, revocado: false },
      data: { revocado: true },
    });
  }

  /**
   * H-01: la revocación condicionada y la creación del nuevo token ocurren en
   * una transacción. Si dos peticiones compiten con el mismo token, la primera
   * revoca (count = 1) y crea; la segunda espera el lock de fila, ve count = 0
   * y no crea nada. Si la creación falla, la revocación se revierte (rollback).
   */
  async rotarAtomicamente(
    hashActual: string,
    nuevo: CrearRefreshTokenData,
  ): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      const revocacion = await tx.refreshToken.updateMany({
        where: {
          tokenHash: hashActual,
          revocado: false,
          expiraEn: { gt: new Date() },
        },
        data: { revocado: true },
      });

      if (revocacion.count !== 1) {
        return false;
      }

      await tx.refreshToken.create({
        data: {
          id: nuevo.id,
          usuarioId: nuevo.usuarioId,
          tokenHash: nuevo.tokenHash,
          expiraEn: nuevo.expiraEn,
        },
      });
      return true;
    });
  }
}
