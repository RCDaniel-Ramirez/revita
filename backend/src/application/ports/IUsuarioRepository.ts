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
  ciudad: string | null;
  direccion: string | null;
  aceptaDatos: boolean;
  fechaAceptacionDatos: Date;
  fechaRegistro: Date;
}

/** Cambios permitidos en el perfil propio (RF04). */
export interface ActualizarPerfilData {
  nombre?: string;
  telefono?: string;
  barrioId?: number;
  ciudad?: string | null;
  direccion?: string | null;
  passwordHash?: string;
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
  actualizarPerfil(id: string, data: ActualizarPerfilData): Promise<Usuario>;
  /** Cambia el rol y revoca todas las sesiones en una sola transacción (RF06, H-05). */
  actualizarRolYRevocarSesiones(id: string, rol: Rol): Promise<Usuario>;
  /** Cambia el estado y revoca todas las sesiones en una sola transacción (RF06, H-05). */
  actualizarActivoYRevocarSesiones(id: string, activo: boolean): Promise<Usuario>;
  actualizarActivo(id: string, activo: boolean): Promise<Usuario>;
  /** Actualiza el perfil y revoca las sesiones en una sola transacción (RF04, H-05). */
  actualizarPerfilYRevocarSesiones(
    id: string,
    data: ActualizarPerfilData,
  ): Promise<Usuario>;
}
