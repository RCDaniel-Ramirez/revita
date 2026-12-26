import { useCallback, useEffect, useRef, useState } from 'react';
import { mensajeDeError } from '../api/clienteHttp';

/**
 * Estado reutilizable de una solicitud asíncrona a la API.
 *
 * - Ejecuta `solicitar` al montar y cada vez que se llama a `recargar`.
 * - Cancela la petición anterior con `AbortController` al desmontar o recargar,
 *   e ignora respuestas tardías para evitar condiciones de carrera.
 * - `error` conserva el mensaje exacto del backend (`{ error }`) o el mensaje
 *   traducido por `clienteHttp` (red, 429, etc.).
 */
export interface ResultadoSolicitud<T> {
  datos: T | null;
  cargando: boolean;
  error: string | null;
  recargar: () => void;
}

function esErrorAbortado(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'name' in error &&
    (error as { name?: unknown }).name === 'AbortError'
  );
}

export function useSolicitud<T>(
  solicitar: (senal?: AbortSignal) => Promise<T>,
): ResultadoSolicitud<T> {
  const [datos, setDatos] = useState<T | null>(null);
  const [cargando, setCargando] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);

  const solicitarRef = useRef(solicitar);
  solicitarRef.current = solicitar;

  useEffect(() => {
    const controlador = new AbortController();
    let activo = true;

    setCargando(true);
    setError(null);

    solicitarRef.current(controlador.signal).then(
      (resultado) => {
        if (!activo) return;
        setDatos(resultado);
        setCargando(false);
      },
      (fallo: unknown) => {
        if (!activo || esErrorAbortado(fallo)) return;
        setError(mensajeDeError(fallo, 'No se pudieron cargar los datos.'));
        setCargando(false);
      },
    );

    return () => {
      activo = false;
      controlador.abort();
    };
  }, [intento]);

  const recargar = useCallback((): void => {
    setIntento((valor) => valor + 1);
  }, []);

  return { datos, cargando, error, recargar };
}
