import { Prisma, PrismaClient } from '@prisma/client';
import type { Reporte as ReportePrisma } from '@prisma/client';
import { EstadoReporte, Reporte } from '../../domain/entities/Reporte';
import {
  CrearReporteData,
  FiltrosPendientes,
  FiltrosReportes,
  IReporteRepository,
  ListadoPendientes,
  ListadoReportes,
  ReportePendiente,
} from '../../application/ports/IReporteRepository';
import { Paginacion } from '../../application/ports/paginacion';

const aDominio = (fila: ReportePrisma): Reporte =>
  Reporte.rehidratar({
    id: fila.id,
    ciudadanoId: fila.ciudadanoId,
    materialId: fila.materialId,
    barrioId: fila.barrioId,
    descripcion: fila.descripcion,
    direccion: fila.direccion,
    fotoUrl: fila.fotoUrl,
    latitud: fila.latitud === null ? null : Number(fila.latitud),
    longitud: fila.longitud === null ? null : Number(fila.longitud),
    estado: fila.estado as EstadoReporte,
    fechaCreacion: fila.fechaCreacion,
  });

/** Adaptador Prisma del puerto IReporteRepository. */
export class PrismaReporteRepository implements IReporteRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async crear(data: CrearReporteData): Promise<Reporte> {
    const fila = await this.prisma.reporte.create({
      data: {
        id: data.id,
        ciudadanoId: data.ciudadanoId,
        materialId: data.materialId,
        barrioId: data.barrioId,
        descripcion: data.descripcion,
        direccion: data.direccion,
        fotoUrl: data.fotoUrl,
        latitud: data.latitud,
        longitud: data.longitud,
      },
    });
    return aDominio(fila);
  }

  async buscarPorId(id: string): Promise<Reporte | null> {
    const fila = await this.prisma.reporte.findUnique({ where: { id } });
    return fila ? aDominio(fila) : null;
  }

  async listarPorCiudadano(
    ciudadanoId: string,
    filtros: FiltrosReportes,
    paginacion: Paginacion,
  ): Promise<ListadoReportes> {
    const where: Prisma.ReporteWhereInput = { ciudadanoId };
    if (filtros.estado) where.estado = filtros.estado;

    const skip = (paginacion.page - 1) * paginacion.limit;

    const [filas, total] = await this.prisma.$transaction([
      this.prisma.reporte.findMany({
        where,
        orderBy: { fechaCreacion: 'desc' },
        skip,
        take: paginacion.limit,
      }),
      this.prisma.reporte.count({ where }),
    ]);

    return { items: filas.map(aDominio), total };
  }

  async listarPendientes(
    filtros: FiltrosPendientes,
    paginacion: Paginacion,
  ): Promise<ListadoPendientes> {
    const where: Prisma.ReporteWhereInput = { estado: 'PENDIENTE' };
    if (filtros.barrioId) where.barrioId = filtros.barrioId;
    if (filtros.materialId) where.materialId = filtros.materialId;

    const skip = (paginacion.page - 1) * paginacion.limit;

    const [filas, total] = await this.prisma.$transaction([
      this.prisma.reporte.findMany({
        where,
        // El más antiguo primero: es el que lleva más tiempo esperando (RF11).
        orderBy: { fechaCreacion: 'asc' },
        skip,
        take: paginacion.limit,
        include: {
          material: { select: { nombre: true } },
          barrio: { select: { nombre: true } },
        },
      }),
      this.prisma.reporte.count({ where }),
    ]);

    const items: ReportePendiente[] = filas.map((fila) => ({
      id: fila.id,
      ciudadanoId: fila.ciudadanoId,
      materialId: fila.materialId,
      materialNombre: fila.material.nombre,
      barrioId: fila.barrioId,
      barrioNombre: fila.barrio.nombre,
      descripcion: fila.descripcion,
      direccion: fila.direccion,
      fotoUrl: fila.fotoUrl,
      latitud: fila.latitud === null ? null : Number(fila.latitud),
      longitud: fila.longitud === null ? null : Number(fila.longitud),
      fechaCreacion: fila.fechaCreacion,
    }));

    return { items, total };
  }

  async cancelar(id: string): Promise<Reporte | null> {
    // UPDATE condicionado al estado: si el gestor ya lo recogió, count = 0.
    const resultado = await this.prisma.reporte.updateMany({
      where: { id, estado: 'PENDIENTE' },
      data: { estado: 'CANCELADO' },
    });

    if (resultado.count === 0) return null;

    const fila = await this.prisma.reporte.findUnique({ where: { id } });
    return fila ? aDominio(fila) : null;
  }
}
