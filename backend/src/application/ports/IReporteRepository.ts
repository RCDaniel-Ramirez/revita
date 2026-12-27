import { Reporte, EstadoReporte } from '../../domain/entities/Reporte';
import { Paginacion } from './paginacion';

export interface CrearReporteData {
  id: string;
  ciudadanoId: string;
  materialId: number;
  barrioId: number;
  descripcion: string | null;
  direccion: string | null;
  fotoUrl: string | null;
  latitud: number | null;
  longitud: number | null;
}

export interface FiltrosReportes {
  estado?: EstadoReporte;
}

export interface ListadoReportes {
  items: Reporte[];
  total: number;
}

export interface FiltrosPendientes {
  barrioId?: number;
  materialId?: number;
}

/**
 * Proyección de lectura para el gestor (RF11).
 * Incluye los nombres de barrio y material para que el cliente de escritorio
 * no tenga que hacer una petición extra por cada reporte.
 */
export interface ReportePendiente {
  id: string;
  ciudadanoId: string;
  materialId: number;
  materialNombre: string;
  barrioId: number;
  barrioNombre: string;
  descripcion: string | null;
  direccion: string | null;
  fotoUrl: string | null;
  latitud: number | null;
  longitud: number | null;
  fechaCreacion: Date;
}

export interface ListadoPendientes {
  items: ReportePendiente[];
  total: number;
}

/** Puerto de persistencia de reportes. */
export interface IReporteRepository {
  crear(data: CrearReporteData): Promise<Reporte>;
  buscarPorId(id: string): Promise<Reporte | null>;
  listarPorCiudadano(
    ciudadanoId: string,
    filtros: FiltrosReportes,
    paginacion: Paginacion,
  ): Promise<ListadoReportes>;
  listarPendientes(
    filtros: FiltrosPendientes,
    paginacion: Paginacion,
  ): Promise<ListadoPendientes>;
  /** Cancela solo si sigue PENDIENTE; devuelve null si otro proceso ya lo cambió. */
  cancelar(id: string): Promise<Reporte | null>;
}
