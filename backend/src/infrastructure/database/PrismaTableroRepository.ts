import { Prisma, PrismaClient } from '@prisma/client';
import {
  FilaTablero,
  ITableroRepository,
} from '../../application/ports/ITableroRepository';

/** Forma cruda de una fila de la vista (nombres físicos y tipos de PostgreSQL). */
interface FilaVista {
  barrio_id: number;
  barrio: string;
  material_id: number;
  material: string;
  total_recolecciones: bigint;
  total_kilos: Prisma.Decimal;
}

/**
 * Adaptador Prisma del tablero público (RF18).
 *
 * Prisma no modela vistas: se consulta v_tablero_publico con SQL parametrizado
 * ($queryRaw), que sigue siendo seguro frente a inyección (RNF13).
 */
export class PrismaTableroRepository implements ITableroRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async obtenerFilas(): Promise<FilaTablero[]> {
    const filas = await this.prisma.$queryRaw<FilaVista[]>`
      SELECT barrio_id, barrio, material_id, material, total_recolecciones, total_kilos
      FROM v_tablero_publico
      ORDER BY barrio_id, material_id
    `;

    return filas.map((fila) => ({
      barrioId: Number(fila.barrio_id),
      barrio: fila.barrio,
      materialId: Number(fila.material_id),
      material: fila.material,
      totalRecolecciones: Number(fila.total_recolecciones),
      totalKilos: Number(fila.total_kilos),
    }));
  }
}
