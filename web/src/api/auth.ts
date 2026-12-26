import { solicitarApi } from './clienteHttp';
import type {
  DatosActualizarPerfil,
  DatosLogin,
  DatosRegistro,
  RespuestaLogin,
  UsuarioPublico,
} from './tipos';

/** Servicios de autenticación y perfil propio (`/auth`). */

export async function registrarCuenta(datos: DatosRegistro): Promise<UsuarioPublico> {
  const { usuario } = await solicitarApi<{ usuario: UsuarioPublico }>('/auth/register', {
    metodo: 'POST',
    cuerpo: datos,
    autenticada: false,
  });
  return usuario;
}

export async function iniciarSesionApi(datos: DatosLogin): Promise<RespuestaLogin> {
  return solicitarApi<RespuestaLogin>('/auth/login', {
    metodo: 'POST',
    cuerpo: datos,
    autenticada: false,
  });
}

/** Revoca el refresh token en el servidor (204 sin cuerpo). */
export async function cerrarSesionApi(refreshToken: string): Promise<void> {
  await solicitarApi<void>('/auth/logout', {
    metodo: 'POST',
    cuerpo: { refreshToken },
    autenticada: false,
  });
}

export async function obtenerPerfilApi(senal?: AbortSignal): Promise<UsuarioPublico> {
  const { usuario } = await solicitarApi<{ usuario: UsuarioPublico }>('/auth/me', {
    senal,
  });
  return usuario;
}

export async function actualizarPerfilApi(
  datos: DatosActualizarPerfil,
): Promise<UsuarioPublico> {
  const { usuario } = await solicitarApi<{ usuario: UsuarioPublico }>('/auth/me', {
    metodo: 'PATCH',
    cuerpo: datos,
  });
  return usuario;
}
