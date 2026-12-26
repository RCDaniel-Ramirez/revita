import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useSesion } from './useSesion';

/** Estado neutro y accesible mientras se restaura la sesión guardada. */
export function PantallaCargandoSesion() {
  return (
    <main className="mx-auto flex min-h-screen max-w-contenedor items-center justify-center px-4 sm:px-6 lg:px-8">
      <p role="status" aria-live="polite" className="text-cuerpo text-tinta-suave">
        Cargando sesión…
      </p>
    </main>
  );
}

/**
 * Exige sesión activa. Si no la hay, redirige a `/login` guardando el destino
 * en `location.state.desde` para volver ahí tras autenticarse.
 */
export function RutaPrivada({ children }: { children: ReactNode }) {
  const { usuario, cargando } = useSesion();
  const ubicacion = useLocation();

  if (cargando) return <PantallaCargandoSesion />;
  if (usuario === null) {
    const desde = `${ubicacion.pathname}${ubicacion.search}${ubicacion.hash}`;
    return <Navigate to="/login" replace state={{ desde }} />;
  }
  return <>{children}</>;
}
