import { Reporte, EstadoReporte } from '../../domain/entities/Reporte';
import { Paginacion } from './paginacion';

export interface CrearReporteData {
  id: string;
  ciudadanoId: string;
  materialId: number;
  barrioId: number;
  descripcion: string | null;
  fotoUrl: string;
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

/** Puerto de persistencia de reportes. */
export interface IReporteRepository {
  crear(data: CrearReporteData): Promise<Reporte>;
  buscarPorId(id: string): Promise<Reporte | null>;
  listarPorCiudadano(
    ciudadanoId: string,
    filtros: FiltrosReportes,
    paginacion: Paginacion,
  ): Promise<ListadoReportes>;
  /** Cancela solo si sigue PENDIENTE; devuelve null si otro proceso ya lo cambió. */
  cancelar(id: string): Promise<Reporte | null>;
}
