import { Prisma, PrismaClient } from '@prisma/client';
import type { Material as MaterialPrisma } from '@prisma/client';
import { Material } from '../../domain/entities/Material';
import { DomainError } from '../../domain/errors/DomainError';
import {
  ActualizarMaterialData,
  CrearMaterialData,
  FiltrosMateriales,
  ICatalogoMaterialesRepository,
  ListadoMateriales,
} from '../../application/ports/IMaterialRepository';
import { Paginacion } from '../../application/ports/paginacion';

const aDominio = (fila: MaterialPrisma): Material =>
  Material.rehidratar({
    id: fila.id,
    nombre: fila.nombre,
    puntosPorKilo: fila.puntosPorKilo,
    activo: fila.activo,
  });

const esConflictoUnico = (error: unknown): boolean =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';

const esNoEncontrado = (error: unknown): boolean =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025';

/** Adaptador Prisma del catálogo de materiales (RF14, RF19). */
export class PrismaMaterialRepository implements ICatalogoMaterialesRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async existeActivo(id: number): Promise<boolean> {
    const material = await this.prisma.material.findFirst({
      where: { id, activo: true },
      select: { id: true },
    });
    return material !== null;
  }

  async crear(data: CrearMaterialData): Promise<Material> {
    try {
      const fila = await this.prisma.material.create({
        data: {
          nombre: data.nombre,
          puntosPorKilo: data.puntosPorKilo,
        },
      });
      return aDominio(fila);
    } catch (error) {
      if (esConflictoUnico(error)) {
        throw new DomainError('Ya existe un material con ese nombre.', 409);
      }
      throw error;
    }
  }

  async buscarPorId(id: number): Promise<Material | null> {
    const fila = await this.prisma.material.findUnique({ where: { id } });
    return fila ? aDominio(fila) : null;
  }

  async existePorNombre(nombre: string, excluirId?: number): Promise<boolean> {
    const fila = await this.prisma.material.findFirst({
      where: {
        nombre: { equals: nombre, mode: 'insensitive' },
        ...(excluirId === undefined ? {} : { id: { not: excluirId } }),
      },
      select: { id: true },
    });
    return fila !== null;
  }

  async actualizar(
    id: number,
    data: ActualizarMaterialData,
  ): Promise<Material | null> {
    try {
      const fila = await this.prisma.material.update({
        where: { id },
        data: {
          ...(data.nombre === undefined ? {} : { nombre: data.nombre }),
          ...(data.puntosPorKilo === undefined
            ? {}
            : { puntosPorKilo: data.puntosPorKilo }),
        },
      });
      return aDominio(fila);
    } catch (error) {
      if (esConflictoUnico(error)) {
        throw new DomainError('Ya existe un material con ese nombre.', 409);
      }
      if (esNoEncontrado(error)) return null;
      throw error;
    }
  }

  async cambiarEstado(id: number, activo: boolean): Promise<Material | null> {
    try {
      const fila = await this.prisma.material.update({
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
    filtros: FiltrosMateriales,
    paginacion: Paginacion,
  ): Promise<ListadoMateriales> {
    const where: Prisma.MaterialWhereInput = {};
    if (filtros.activo !== undefined) where.activo = filtros.activo;

    const skip = (paginacion.page - 1) * paginacion.limit;

    const [filas, total] = await this.prisma.$transaction([
      this.prisma.material.findMany({
        where,
        orderBy: { nombre: 'asc' },
        skip,
        take: paginacion.limit,
      }),
      this.prisma.material.count({ where }),
    ]);

    return { items: filas.map(aDominio), total };
  }

  async listarActivos(): Promise<Material[]> {
    const filas = await this.prisma.material.findMany({
      where: { activo: true },
      orderBy: { nombre: 'asc' },
    });
    return filas.map(aDominio);
  }
}
