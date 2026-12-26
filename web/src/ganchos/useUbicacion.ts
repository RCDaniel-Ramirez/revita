import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Wrapper opcional sobre `navigator.geolocation.getCurrentPosition` (RF09).
 *
 * - No solicita ubicación al montar: solo cuando el usuario llama a
 *   `obtenerUbicacion` (permiso explícito tras un clic).
 * - Mantiene los estados de carga, error y el par latitud/longitud.
 * - `limpiarUbicacion` descarta la ubicación obtenida y las solicitudes en curso.
 */

export const MENSAJE_UBICACION_NO_DISPONIBLE =
  'No se pudo obtener la ubicación. Puedes enviar el reporte sin ella.';

export interface ResultadoUbicacion {
  obteniendo: boolean;
  error: string | null;
  latitud: number | null;
  longitud: number | null;
  obtenerUbicacion: () => void;
  limpiarUbicacion: () => void;
}

function obtenerGeolocalizacion(): Geolocation | null {
  if (typeof navigator === 'undefined') return null;
  const geolocalizacion = (
    navigator as Navigator & { geolocation?: Geolocation }
  ).geolocation;
  if (
    geolocalizacion === undefined ||
    typeof geolocalizacion.getCurrentPosition !== 'function'
  ) {
    return null;
  }
  return geolocalizacion;
}

export function useUbicacion(): ResultadoUbicacion {
  const [obteniendo, setObteniendo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [latitud, setLatitud] = useState<number | null>(null);
  const [longitud, setLongitud] = useState<number | null>(null);
  const solicitudRef = useRef(0);

  // Al desmontar se invalidan las respuestas tardías del navegador.
  useEffect(
    () => () => {
      solicitudRef.current += 1;
    },
    [],
  );

  const obtenerUbicacion = useCallback((): void => {
    const geolocalizacion = obtenerGeolocalizacion();
    if (geolocalizacion === null) {
      setObteniendo(false);
      setError(MENSAJE_UBICACION_NO_DISPONIBLE);
      return;
    }

    const numeroSolicitud = solicitudRef.current + 1;
    solicitudRef.current = numeroSolicitud;
    setObteniendo(true);
    setError(null);

    geolocalizacion.getCurrentPosition(
      (posicion) => {
        if (solicitudRef.current !== numeroSolicitud) return;
        setLatitud(posicion.coords.latitude);
        setLongitud(posicion.coords.longitude);
        setObteniendo(false);
      },
      () => {
        if (solicitudRef.current !== numeroSolicitud) return;
        setObteniendo(false);
        setError(MENSAJE_UBICACION_NO_DISPONIBLE);
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
    );
  }, []);

  const limpiarUbicacion = useCallback((): void => {
    solicitudRef.current += 1;
    setObteniendo(false);
    setError(null);
    setLatitud(null);
    setLongitud(null);
  }, []);

  return {
    obteniendo,
    error,
    latitud,
    longitud,
    obtenerUbicacion,
    limpiarUbicacion,
  };
}
