import { solicitarApi } from './clienteHttp';
import type {
  BarrioPublico,
  DatosActualizarBarrio,
  DatosActualizarMaterial,
  DatosActualizarRecompensa,
  DatosCambiarEstado,
  DatosCambiarRol,
  DatosCrearBarrio,
  DatosCrearMaterial,
  DatosCrearRecompensa,
  DatosCrearUsuarioInterno,
  FiltrosCatalogoAdmin,
  FiltrosUsuarios,
  ListadoBarriosAdmin,
  ListadoMaterialesAdmin,
  ListadoRecompensasAdmin,
  ListadoUsuarios,
  MaterialPublico,
  RecompensaPublica,
  UsuarioPublico,
} from './tipos';

/** API de administraciÃ³n (RF05, RF06, RF17, RF19). Requiere rol ADMIN. */

// --- Usuarios (RF05, RF06) ---

export async function listarUsuarios(
  filtros: FiltrosUsuarios = {},
  senal?: AbortSignal,
): Promise<ListadoUsuarios> {
  return solicitarApi<ListadoUsuarios>('/admin/usuarios', {
    parametros: {
      rol: filtros.rol,
      activo:
        typeof filtros.activo === 'boolean' ? String(filtros.activo) : undefined,
      page: filtros.page,
      limit: filtros.limit,
    },
    senal,
  });
}

export async function crearUsuarioInterno(
  datos: DatosCrearUsuarioInterno,
): Promise<UsuarioPublico> {
  const { usuario } = await solicitarApi<{ usuario: UsuarioPublico }>(
    '/admin/usuarios',
    { metodo: 'POST', cuerpo: datos },
  );
  return usuario;
}

export async function cambiarRolUsuario(
  id: string,
  datos: DatosCambiarRol,
): Promise<UsuarioPublico> {
  const { usuario } = await solicitarApi<{ usuario: UsuarioPublico }>(
    `/admin/usuarios/${encodeURIComponent(id)}/rol`,
    { metodo: 'PATCH', cuerpo: datos },
  );
  return usuario;
}

export async function cambiarEstadoUsuario(
  id: string,
  datos: DatosCambiarEstado,
): Promise<UsuarioPublico> {
  const { usuario } = await solicitarApi<{ usuario: UsuarioPublico }>(
    `/admin/usuarios/${encodeURIComponent(id)}/estado`,
    { metodo: 'PATCH', cuerpo: datos },
  );
  return usuario;
}

// --- Barrios (RF19) ---

export async function listarBarriosAdmin(
  filtros: FiltrosCatalogoAdmin = {},
  senal?: AbortSignal,
): Promise<ListadoBarriosAdmin> {
  return solicitarApi<ListadoBarriosAdmin>('/admin/barrios', {
    parametros: {
      activo:
        typeof filtros.activo === 'boolean' ? String(filtros.activo) : undefined,
      page: filtros.page,
      limit: filtros.limit,
    },
    senal,
  });
}

export async function crearBarrio(datos: DatosCrearBarrio): Promise<BarrioPublico> {
  const { barrio } = await solicitarApi<{ barrio: BarrioPublico }>('/admin/barrios', {
    metodo: 'POST',
    cuerpo: datos,
  });
  return barrio;
}

export async function actualizarBarrio(
  id: number,
  datos: DatosActualizarBarrio,
): Promise<BarrioPublico> {
  const { barrio } = await solicitarApi<{ barrio: BarrioPublico }>(
    `/admin/barrios/${id}`,
    { metodo: 'PATCH', cuerpo: datos },
  );
  return barrio;
}

export async function cambiarEstadoBarrio(
  id: number,
  datos: DatosCambiarEstado,
): Promise<BarrioPublico> {
  const { barrio } = await solicitarApi<{ barrio: BarrioPublico }>(
    `/admin/barrios/${id}/estado`,
    { metodo: 'PATCH', cuerpo: datos },
  );
  return barrio;
}

// --- Materiales (RF19) ---

export async function listarMaterialesAdmin(
  filtros: FiltrosCatalogoAdmin = {},
  senal?: AbortSignal,
): Promise<ListadoMaterialesAdmin> {
  return solicitarApi<ListadoMaterialesAdmin>('/admin/materiales', {
    parametros: {
      activo:
        typeof filtros.activo === 'boolean' ? String(filtros.activo) : undefined,
      page: filtros.page,
      limit: filtros.limit,
    },
    senal,
  });
}

export async function crearMaterial(datos: DatosCrearMaterial): Promise<MaterialPublico> {
  const { material } = await solicitarApi<{ material: MaterialPublico }>('/admin/materiales', {
    metodo: 'POST',
    cuerpo: datos,
  });
  return material;
}

export async function actualizarMaterial(
  id: number,
  datos: DatosActualizarMaterial,
): Promise<MaterialPublico> {
  const { material } = await solicitarApi<{ material: MaterialPublico }>(
    `/admin/materiales/${id}`,
    { metodo: 'PATCH', cuerpo: datos },
  );
  return material;
}

export async function cambiarEstadoMaterial(
  id: number,
  datos: DatosCambiarEstado,
): Promise<MaterialPublico> {
  const { material } = await solicitarApi<{ material: MaterialPublico }>(
    `/admin/materiales/${id}/estado`,
    { metodo: 'PATCH', cuerpo: datos },
  );
  return material;
}

// --- Recompensas (RF17) ---

export async function listarRecompensasAdmin(
  filtros: FiltrosCatalogoAdmin = {},
  senal?: AbortSignal,
): Promise<ListadoRecompensasAdmin> {
  return solicitarApi<ListadoRecompensasAdmin>('/admin/recompensas', {
    parametros: {
      activo:
        typeof filtros.activo === 'boolean' ? String(filtros.activo) : undefined,
      page: filtros.page,
      limit: filtros.limit,
    },
    senal,
  });
}

export async function crearRecompensa(
  datos: DatosCrearRecompensa,
): Promise<RecompensaPublica> {
  const { recompensa } = await solicitarApi<{ recompensa: RecompensaPublica }>(
    '/admin/recompensas',
    { metodo: 'POST', cuerpo: datos },
  );
  return recompensa;
}

export async function actualizarRecompensa(
  id: number,
  datos: DatosActualizarRecompensa,
): Promise<RecompensaPublica> {
  const { recompensa } = await solicitarApi<{ recompensa: RecompensaPublica }>(
    `/admin/recompensas/${id}`,
    { metodo: 'PATCH', cuerpo: datos },
  );
  return recompensa;
}

export async function cambiarEstadoRecompensa(
  id: number,
  datos: DatosCambiarEstado,
): Promise<RecompensaPublica> {
  const { recompensa } = await solicitarApi<{ recompensa: RecompensaPublica }>(
    `/admin/recompensas/${id}/estado`,
    { metodo: 'PATCH', cuerpo: datos },
  );
  return recompensa;
}
