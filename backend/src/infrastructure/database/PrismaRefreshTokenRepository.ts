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

  async revocarTodosDeUsuario(usuarioId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { usuarioId, revocado: false },
      data: { revocado: true },
    });
  }
}
