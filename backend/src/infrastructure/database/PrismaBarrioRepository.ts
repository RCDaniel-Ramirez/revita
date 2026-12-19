import { Prisma, PrismaClient } from '@prisma/client';
import type { Barrio as BarrioPrisma } from '@prisma/client';
import { Barrio } from '../../domain/entities/Barrio';
import { DomainError } from '../../domain/errors/DomainError';
import {
  ActualizarBarrioData,
  CrearBarrioData,
  FiltrosBarrios,
  ICatalogoBarriosRepository,
  ListadoBarrios,
} from '../../application/ports/IBarrioRepository';
import { Paginacion } from '../../application/ports/paginacion';

const aDominio = (fila: BarrioPrisma): Barrio =>
  Barrio.rehidratar({
    id: fila.id,
    nombre: fila.nombre,
    activo: fila.activo,
  });

const esConflictoUnico = (error: unknown): boolean =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';

const esNoEncontrado = (error: unknown): boolean =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025';

/** Adaptador Prisma del catálogo de barrios (RF01, RF19). */
export class PrismaBarrioRepository implements ICatalogoBarriosRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async existeActivo(id: number): Promise<boolean> {
    const barrio = await this.prisma.barrio.findFirst({
      where: { id, activo: true },
      select: { id: true },
    });
    return barrio !== null;
  }

  async crear(data: CrearBarrioData): Promise<Barrio> {
    try {
      const fila = await this.prisma.barrio.create({
        data: { nombre: data.nombre },
      });
      return aDominio(fila);
    } catch (error) {
      if (esConflictoUnico(error)) {
        throw new DomainError('Ya existe un barrio con ese nombre.', 409);
      }
      throw error;
    }
  }

  async buscarPorId(id: number): Promise<Barrio | null> {
    const fila = await this.prisma.barrio.findUnique({ where: { id } });
    return fila ? aDominio(fila) : null;
  }

  async existePorNombre(nombre: string, excluirId?: number): Promise<boolean> {
    const fila = await this.prisma.barrio.findFirst({
      where: {
        nombre: { equals: nombre, mode: 'insensitive' },
        ...(excluirId === undefined ? {} : { id: { not: excluirId } }),
      },
      select: { id: true },
    });
    return fila !== null;
  }

  async actualizar(id: number, data: ActualizarBarrioData): Promise<Barrio | null> {
    try {
      const fila = await this.prisma.barrio.update({
        where: { id },
        data: {
          ...(data.nombre === undefined ? {} : { nombre: data.nombre }),
        },
      });
      return aDominio(fila);
    } catch (error) {
      if (esConflictoUnico(error)) {
        throw new DomainError('Ya existe un barrio con ese nombre.', 409);
      }
      if (esNoEncontrado(error)) return null;
      throw error;
    }
  }

  async cambiarEstado(id: number, activo: boolean): Promise<Barrio | null> {
    try {
      const fila = await this.prisma.barrio.update({
        where: { id },
        data: { activo },
      });
      return aDominio(fila);
    } catch (error) {
      if (esNoEncontrado(error)) return null;
      throw error;
    }
  }

  async listar(
    filtros: FiltrosBarrios,
    paginacion: Paginacion,
  ): Promise<ListadoBarrios> {
    const where: Prisma.BarrioWhereInput = {};
    if (filtros.activo !== undefined) where.activo = filtros.activo;

    const skip = (paginacion.page - 1) * paginacion.limit;

    const [filas, total] = await this.prisma.$transaction([
      this.prisma.barrio.findMany({
        where,
        orderBy: { nombre: 'asc' },
        skip,
        take: paginacion.limit,
      }),
      this.prisma.barrio.count({ where }),
    ]);

    return { items: filas.map(aDominio), total };
  }

  async listarActivos(): Promise<Barrio[]> {
    const filas = await this.prisma.barrio.findMany({
      where: { activo: true },
      orderBy: { nombre: 'asc' },
    });
    return filas.map(aDominio);
  }
}
