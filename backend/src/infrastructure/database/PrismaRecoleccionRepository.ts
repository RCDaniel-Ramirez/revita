import { PrismaClient } from '@prisma/client';
import {
  IRecoleccionRepository,
  RegistrarRecoleccionInput,
  RegistrarRecoleccionOutput,
} from '../../application/use-cases/recolecciones/RegistrarRecoleccionUseCase';
import { DomainError } from '../../domain/errors/DomainError';

/**
 * Adaptador Prisma del puerto IRecoleccionRepository.
 *
 * Por qué una transacción interactiva + SELECT ... FOR UPDATE:
 *  - Dos gestores podrían pulsar "Recoger" a la vez sobre el mismo reporte.
 *  - El UNIQUE(reporte_id) evita el duplicado, pero sin bloqueo la segunda
 *    transacción fallaría con un error de BD poco claro.
 *  - FOR UPDATE serializa el acceso: la segunda espera y recibe un 409 legible.
 */
export class PrismaRecoleccionRepository implements IRecoleccionRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async ejecutarRecoleccionAtomica(
    input: RegistrarRecoleccionInput,
  ): Promise<RegistrarRecoleccionOutput> {
    return this.prisma.$transaction(async (tx) => {
      // Bloqueo pesimista a nivel de fila para evitar doble recolección concurrente (RNF10)
      const rows = await tx.$queryRaw<
        Array<{ id: string; estado: string; ciudadano_id: string; material_id: number }>
      >`
        SELECT id, estado::text, ciudadano_id, material_id
        FROM reportes
        WHERE id = ${input.reporteId}::uuid
        FOR UPDATE
      `;

      const reporte = rows[0];
      if (!reporte) {
        throw new DomainError('Reporte no encontrado.', 404);
      }
      if (reporte.estado !== 'PENDIENTE') {
        throw new DomainError('El reporte ya fue recogido o cancelado.', 409);
      }

      const material = await tx.material.findUniqueOrThrow({
        where: { id: reporte.material_id },
      });

      const puntosGenerados = Math.round(input.pesoKg * material.puntosPorKilo);

      // movimientos_puntos exige puntos > 0: si el peso es tan bajo que redondea
      // a cero, se rechaza en vez de dejar un movimiento vacío o un saldo sin
      // respaldo en el ledger (RNF10).
      if (puntosGenerados <= 0) {
        throw new DomainError('El peso es demasiado bajo para generar puntos.', 400);
      }

      const recoleccion = await tx.recoleccion.create({
        data: {
          reporteId: input.reporteId,
          gestorId: input.gestorId,
          pesoKg: input.pesoKg,
          puntosGenerados,
        },
      });

      await tx.reporte.update({
        where: { id: input.reporteId },
        data: { estado: 'RECOGIDO' },
      });

      await tx.movimientoPuntos.create({
        data: {
          ciudadanoId: reporte.ciudadano_id,
          tipo: 'GANADO',
          puntos: puntosGenerados,
          recoleccionId: recoleccion.id,
        },
      });

      await tx.usuario.update({
        where: { id: reporte.ciudadano_id },
        data: { saldoPuntos: { increment: puntosGenerados } },
      });

      return { recoleccionId: recoleccion.id, puntosGenerados };
    });
  }
}
