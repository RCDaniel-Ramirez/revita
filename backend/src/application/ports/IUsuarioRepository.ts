import { Rol, Usuario } from '../../domain/entities/Usuario';
import { Paginacion } from './paginacion';

export type { Paginacion } from './paginacion';

export interface CrearUsuarioData {
  id: string;
  nombre: string;
  correo: string;
  telefono: string;
  passwordHash: string;
  rol: Rol;
  barrioId: number | null;
  aceptaDatos: boolean;
  fechaAceptacionDatos: Date;
  fechaRegistro: Date;
}

export interface FiltrosListadoUsuarios {
  rol?: Rol;
  activo?: boolean;
}

export interface ListadoUsuarios {
  items: Usuario[];
  total: number;
  page: number;
  limit: number;
}

/** Puerto de persistencia de usuarios. La infraestructura (Prisma) lo implementa. */
export interface IUsuarioRepository {
  buscarPorCorreo(correo: string): Promise<Usuario | null>;
  buscarPorId(id: string): Promise<Usuario | null>;
  existePorCorreo(correo: string): Promise<boolean>;
  crear(data: CrearUsuarioData): Promise<Usuario>;
  listar(filtros: FiltrosListadoUsuarios, paginacion: Paginacion): Promise<ListadoUsuarios>;
  actualizarRol(id: string, rol: Rol): Promise<Usuario>;
  actualizarActivo(id: string, activo: boolean): Promise<Usuario>;
}
