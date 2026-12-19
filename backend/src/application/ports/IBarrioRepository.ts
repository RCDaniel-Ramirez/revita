import { Barrio } from '../../domain/entities/Barrio';
import { Paginacion } from './paginacion';

/** Puerto de consulta de barrios. Solo lo que la capa de aplicación necesita hoy. */
export interface IBarrioRepository {
  existeActivo(id: number): Promise<boolean>;
}

export interface CrearBarrioData {
  nombre: string;
}

export interface ActualizarBarrioData {
  nombre?: string;
}

export interface FiltrosBarrios {
  activo?: boolean;
}

export interface ListadoBarrios {
  items: Barrio[];
  total: number;
}

/**
 * Puerto de gestión del catálogo de barrios (RF19).
 * Separado de IBarrioRepository para que los módulos que solo consultan
 * (registro, reportes) no dependan de operaciones de administración.
 */
export interface ICatalogoBarriosRepository extends IBarrioRepository {
  crear(data: CrearBarrioData): Promise<Barrio>;
  buscarPorId(id: number): Promise<Barrio | null>;
  /** Compara sin distinguir mayúsculas; excluye el propio id al editar. */
  existePorNombre(nombre: string, excluirId?: number): Promise<boolean>;
  actualizar(id: number, data: ActualizarBarrioData): Promise<Barrio | null>;
  cambiarEstado(id: number, activo: boolean): Promise<Barrio | null>;
  listar(filtros: FiltrosBarrios, paginacion: Paginacion): Promise<ListadoBarrios>;
  /** Todos los activos ordenados por nombre, sin paginar (formularios). */
  listarActivos(): Promise<Barrio[]>;
}
