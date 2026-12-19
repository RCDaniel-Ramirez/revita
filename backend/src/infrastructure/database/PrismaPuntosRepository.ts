import { Prisma, PrismaClient } from '@prisma/client';
import { DomainError } from '../../domain/errors/DomainError';
import {
  CanjearRecompensaInput,
  CanjearRecompensaOutput,
  ICanjeRepository,
} from '../../application/ports/ICanjeRepository';
import {
  FiltrosMovimientos,
  IPuntosRepository,
  ListadoMovimientos,
  MovimientoPuntosPublico,
} from '../../application/ports/IPuntosRepository';
import { Paginacion } from '../../application/ports/paginacion';

/**
 * Adaptador Prisma del ledger de puntos (RF15, RF16).
 *
 * Implementa lectura (saldo e historial) y el canje atómico.
 */
export class PrismaPuntosRepository implements IPuntosRepository, ICanjeRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async obtenerSaldo(ciudadanoId: string): Promise<number | null> {
    const usuario = await this.prisma.usuario.findUnique({
      where: { id: ciudadanoId },
      select: { saldoPuntos: true },
    });
    return usuario ? usuario.saldoPuntos : null;
  }

  async listarMovimientos(
    ciudadanoId: string,
    filtros: FiltrosMovimientos,
    paginacion: Paginacion,
  ): Promise<ListadoMovimientos> {
    const where: Prisma.MovimientoPuntosWhereInput = { ciudadanoId };
    if (filtros.tipo) where.tipo = filtros.tipo;

    const skip = (paginacion.page - 1) * paginacion.limit;

    const [filas, total] = await this.prisma.$transaction([
      this.prisma.movimientoPuntos.findMany({
        where,
        orderBy: { fecha: 'desc' },
        skip,
        take: paginacion.limit,
        include: {
          recompensa: { select: { nombre: true } },
          recoleccion: {
            select: {
              pesoKg: true,
              reporte: {
                select: { material: { select: { nombre: true } } },
              },
            },
          },
        },
      }),
      this.prisma.movimientoPuntos.count({ where }),
    ]);

    const items: MovimientoPuntosPublico[] = filas.map((fila) => ({
      id: fila.id,
      tipo: fila.tipo,
      puntos: fila.puntos,
      fecha: fila.fecha,
      recoleccionId: fila.recoleccionId,
      recompensaId: fila.recompensaId,
      materialNombre: fila.recoleccion?.reporte.material.nombre ?? null,
      pesoKg:
        fila.recoleccion === null ? null : Number(fila.recoleccion.pesoKg),
      recompensaNombre: fila.recompensa?.nombre ?? null,
    }));

    return { items, total };
  }

  /**
   * Canje atómico (RF16, RNF10).
   *
   * Por qué el descuento es un UPDATE condicionado y no leer-y-luego-restar:
   *  - `saldo_puntos >= costo_puntos` se evalúa dentro del UPDATE, con la fila
   *    bloqueada por PostgreSQL; dos canjes simultáneos no pueden dejar el
   *    saldo negativo.
   *  - El movimiento CANJEADO se inserta en la misma transacción: si falla, se
   *    revierte el descuento y viceversa.
   */
  async ejecutarCanjeAtomico(
    input: CanjearRecompensaInput,
  ): Promise<CanjearRecompensaOutput> {
    return this.prisma.$transaction(async (tx) => {
      const ciudadano = await tx.usuario.findUnique({
        where: { id: input.ciudadanoId },
        select: { id: true, activo: true, rol: true },
      });
      if (!ciudadano) {
        throw new DomainError('Usuario no encontrado.', 404);
      }
      if (!ciudadano.activo) {
        throw new DomainError('La cuenta está desactivada.', 403);
      }
      if (ciudadano.rol !== 'CIUDADANO') {
        throw new DomainError('Solo un ciudadano puede canjear recompensas.', 403);
      }

      const recompensa = await tx.recompensa.findUnique({
        where: { id: input.recompensaId },
      });
      if (!recompensa) {
        throw new DomainError('Recompensa no encontrada.', 404);
      }
      if (!recompensa.activo) {
        throw new DomainError('La recompensa no está disponible.', 400);
      }

      const descuento = await tx.usuario.updateMany({
        where: {
          id: input.ciudadanoId,
          activo: true,
          saldoPuntos: { gte: recompensa.costoPuntos },
        },
        data: { saldoPuntos: { decrement: recompensa.costoPuntos } },
      });
      if (descuento.count === 0) {
        throw new DomainError('Saldo insuficiente para canjear esta recompensa.', 409);
      }

      const movimiento = await tx.movimientoPuntos.create({
        data: {
          ciudadanoId: input.ciudadanoId,
          tipo: 'CANJEADO',
          puntos: recompensa.costoPuntos,
          recompensaId: recompensa.id,
        },
      });

      const actualizado = await tx.usuario.findUniqueOrThrow({
        where: { id: input.ciudadanoId },
        select: { saldoPuntos: true },
      });

      return {
        movimientoId: movimiento.id,
        puntosDescontados: recompensa.costoPuntos,
        saldoRestante: actualizado.saldoPuntos,
      };
    });
  }
}
