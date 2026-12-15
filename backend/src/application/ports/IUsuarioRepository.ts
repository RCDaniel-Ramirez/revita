import { Rol, Usuario } from '../../domain/entities/Usuario';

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

/** Puerto de persistencia de usuarios. La infraestructura (Prisma) lo implementa. */
export interface IUsuarioRepository {
  buscarPorCorreo(correo: string): Promise<Usuario | null>;
  buscarPorId(id: string): Promise<Usuario | null>;
  existePorCorreo(correo: string): Promise<boolean>;
  crear(data: CrearUsuarioData): Promise<Usuario>;
}
