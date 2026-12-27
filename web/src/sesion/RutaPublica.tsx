import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import type { Rol } from '../api/tipos';
import { PantallaCargandoSesion } from './RutaPrivada';
import { useSesion } from './useSesion';

const RUTAS_SOLO_VISITANTE = ['/login', '/registro'];

/** Ruta de inicio según el rol tras autenticarse (`DISENO.md` §7.1). */
export function rutaInicioPorRol(rol: Rol): string {
  if (rol === 'CIUDADANO') return '/reportes';
  if (rol === 'GESTOR') return '/recolecciones';
  return '/admin/usuarios';
}

/**
 * Extrae un destino interno seguro desde `location.state.desde`.
 * Rechaza URL externas (`//host`, `https://...`) y las propias de invitado
 * para evitar bucles de redirección.
 */
export function obtenerDestinoPendiente(estado: unknown): string | null {
  if (typeof estado !== 'object' || estado === null) return null;
  const desde = (estado as { desde?: unknown }).desde;
  if (typeof desde !== 'string') return null;
  if (!desde.startsWith('/') || desde.startsWith('//')) return null;
  const rutaBase = desde.split('?')[0] ?? '';
  if (RUTAS_SOLO_VISITANTE.includes(rutaBase)) return null;
  return desde;
}

/**
 * Para `/login` y `/registro`: si ya hay sesión, redirige al destino pendiente
 * o a la ruta de inicio del rol sin mostrar el formulario.
 */
export function RutaPublica({ children }: { children: ReactNode }) {
  const { usuario, cargando } = useSesion();
  const ubicacion = useLocation();

  if (cargando) return <PantallaCargandoSesion />;
  if (usuario !== null) {
    const destino = obtenerDestinoPendiente(ubicacion.state) ?? rutaInicioPorRol(usuario.rol);
    return <Navigate to={destino} replace />;
  }
  return <>{children}</>;
}
