import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import type { Rol } from '../api/tipos';
import { PantallaCargandoSesion } from './RutaPrivada';
import { useSesion } from './useSesion';

interface PropsRutaPorRol {
  roles: Rol[];
  children: ReactNode;
}

/**
 * Exige sesión activa y rol permitido.
 * - Sin sesión → `/login` con destino pendiente.
 * - Con sesión pero rol no permitido (p. ej. GESTOR/ADMIN en rutas
 *   ciudadanas) → `/sin-acceso`, según `DISENO.md` §7.10.
 */
export function RutaPorRol({ roles, children }: PropsRutaPorRol) {
  const { usuario, cargando } = useSesion();
  const ubicacion = useLocation();

  if (cargando) return <PantallaCargandoSesion />;
  if (usuario === null) {
    const desde = `${ubicacion.pathname}${ubicacion.search}${ubicacion.hash}`;
    return <Navigate to="/login" replace state={{ desde }} />;
  }
  if (!roles.includes(usuario.rol)) {
    return <Navigate to="/sin-acceso" replace />;
  }
  return <>{children}</>;
}
