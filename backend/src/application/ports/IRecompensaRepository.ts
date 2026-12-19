import { Recompensa } from '../../domain/entities/Recompensa';
import { Paginacion } from './paginacion';

export interface CrearRecompensaData {
  nombre: string;
  descripcion: string | null;
  costoPuntos: number;
}

export interface ActualizarRecompensaData {
  nombre?: string;
  descripcion?: string | null;
  costoPuntos?: number;
}

export interface FiltrosRecompensas {
  activo?: boolean;
}

export interface ListadoRecompensas {
  items: Recompensa[];
  total: number;
}

/** Puerto de persistencia del catálogo de recompensas (RF16, RF17). */
export interface IRecompensaRepository {
  crear(data: CrearRecompensaData): Promise<Recompensa>;
  buscarPorId(id: number): Promise<Recompensa | null>;
  /** Compara sin distinguir mayúsculas; excluye el propio id al editar. */
  existePorNombre(nombre: string, excluirId?: number): Promise<boolean>;
  actualizar(id: number, data: ActualizarRecompensaData): Promise<Recompensa | null>;
  cambiarEstado(id: number, activo: boolean): Promise<Recompensa | null>;
  listar(filtros: FiltrosRecompensas, paginacion: Paginacion): Promise<ListadoRecompensas>;
}
