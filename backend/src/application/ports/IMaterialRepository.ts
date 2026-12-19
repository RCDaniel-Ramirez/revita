import { Material } from '../../domain/entities/Material';
import { Paginacion } from './paginacion';

/** Puerto de consulta de materiales. Solo lo que la capa de aplicación necesita hoy. */
export interface IMaterialRepository {
  existeActivo(id: number): Promise<boolean>;
}

export interface CrearMaterialData {
  nombre: string;
  puntosPorKilo: number;
}

export interface ActualizarMaterialData {
  nombre?: string;
  puntosPorKilo?: number;
}

export interface FiltrosMateriales {
  activo?: boolean;
}

export interface ListadoMateriales {
  items: Material[];
  total: number;
}

/**
 * Puerto de gestión del catálogo de materiales (RF19).
 * Separado de IMaterialRepository para que los reportes solo dependan de la
 * existencia de un material activo y no de la administración del catálogo.
 */
export interface ICatalogoMaterialesRepository extends IMaterialRepository {
  crear(data: CrearMaterialData): Promise<Material>;
  buscarPorId(id: number): Promise<Material | null>;
  /** Compara sin distinguir mayúsculas; excluye el propio id al editar. */
  existePorNombre(nombre: string, excluirId?: number): Promise<boolean>;
  actualizar(id: number, data: ActualizarMaterialData): Promise<Material | null>;
  cambiarEstado(id: number, activo: boolean): Promise<Material | null>;
  listar(filtros: FiltrosMateriales, paginacion: Paginacion): Promise<ListadoMateriales>;
  /** Todos los activos ordenados por nombre, sin paginar (formularios). */
  listarActivos(): Promise<Material[]>;
}
