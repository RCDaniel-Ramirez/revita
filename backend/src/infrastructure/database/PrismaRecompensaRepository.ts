import { Prisma, PrismaClient } from '@prisma/client';
import type { Recompensa as RecompensaPrisma } from '@prisma/client';
import { Recompensa } from '../../domain/entities/Recompensa';
import { DomainError } from '../../domain/errors/DomainError';
import {
  ActualizarRecompensaData,
  CrearRecompensaData,
  FiltrosRecompensas,
  IRecompensaRepository,
  ListadoRecompensas,
} from '../../application/ports/IRecompensaRepository';
import { Paginacion } from '../../application/ports/paginacion';

const aDominio = (fila: RecompensaPrisma): Recompensa =>
  Recompensa.rehidratar({
    id: fila.id,
    nombre: fila.nombre,
    descripcion: fila.descripcion,
    costoPuntos: fila.costoPuntos,
    activo: fila.activo,
  });

const esConflictoUnico = (error: unknown): boolean =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';

/** Adaptador Prisma del puerto IRecompensaRepository (RF16, RF17). */
export class PrismaRecompensaRepository implements IRecompensaRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async crear(data: CrearRecompensaData): Promise<Recompensa> {
    try {
      const fila = await this.prisma.recompensa.create({
        data: {
          nombre: data.nombre,
          descripcion: data.descripcion,
          costoPuntos: data.costoPuntos,
        },
      });
      return aDominio(fila);
    } catch (error) {
      // Carrera entre dos administradores creando el mismo nombre: la BD decide.
      if (esConflictoUnico(error)) {
        throw new DomainError('Ya existe una recompensa con ese nombre.', 409);
      }
      throw error;
    }
  }

  async buscarPorId(id: number): Promise<Recompensa | null> {
    const fila = await this.prisma.recompensa.findUnique({ where: { id } });
    return fila ? aDominio(fila) : null;
  }

  async existePorNombre(nombre: string, excluirId?: number): Promise<boolean> {
    const fila = await this.prisma.recompensa.findFirst({
      where: {
        nombre: { equals: nombre, mode: 'insensitive' },
        ...(excluirId === undefined ? {} : { id: { not: excluirId } }),
      },
      select: { id: true },
    });
    return fila !== null;
  }

  async actualizar(id: number, data: ActualizarRecompensaData): Promise<Recompensa | null> {
    try {
      const fila = await this.prisma.recompensa.update({
        where: { id },
        data: {
          ...(data.nombre === undefined ? {} : { nombre: data.nombre }),
          ...(data.descripcion === undefined ? {} : { descripcion: data.descripcion }),
          ...(data.costoPuntos === undefined ? {} : { costoPuntos: data.costoPuntos }),
        },
      });
      return aDominio(fila);
    } catch (error) {
      if (esConflictoUnico(error)) {
        throw new DomainError('Ya existe una recompensa con ese nombre.', 409);
      }
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        return null;
      }
      throw error;
    }
  }

  async cambiarEstado(id: number, activo: boolean): Promise<Recompensa | null> {
    try {
      const fila = await this.prisma.recompensa.update({
        where: { id },
        data: { activo },
      });
      return aDominio(fila);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        return null;
      }
      throw error;
    }
  }

  async listar(
    filtros: FiltrosRecompensas,
    paginacion: Paginacion,
  ): Promise<ListadoRecompensas> {
    const where: Prisma.RecompensaWhereInput = {};
    if (filtros.activo !== undefined) where.activo = filtros.activo;

    const skip = (paginacion.page - 1) * paginacion.limit;

    const [filas, total] = await this.prisma.$transaction([
      this.prisma.recompensa.findMany({
        where,
        // Primero las más económicas: el ciudadano ve antes lo que puede pagar.
        orderBy: [{ costoPuntos: 'asc' }, { nombre: 'asc' }],
        skip,
        take: paginacion.limit,
      }),
      this.prisma.recompensa.count({ where }),
    ]);

    return { items: filas.map(aDominio), total };
  }
}
