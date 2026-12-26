import { emitirEventoSesion } from '../sesion/eventos';
import {
  guardarTokens,
  limpiarTokens,
  obtenerRefreshToken,
} from './almacenTokens';

/**
 * Renovación atómica de sesión (H-01) desde el cliente.
 *
 * - Single-flight en memoria: N peticiones concurrentes que reciben 401
 *   comparten una sola promesa y un solo `POST /auth/refresh`.
 * - Candado entre pestañas con `navigator.locks` (`revita-refresco`) y mutex
 *   en memoria como respaldo si la API no existe (jsdom, navegadores antiguos).
 * - El refresh token se lee de localStorage DENTRO del candado: si otra
 *   pestaña ya rotó el token, se usa el nuevo en lugar del obsoleto.
 * - Cualquier fallo limpia los tokens y emite `cierreSesion`.
 */

// Base de la API compartida con `clienteHttp.ts` (este módulo no lo importa
// para no crear un ciclo: `clienteHttp` sí importa `refrescarAccessToken`).
export const URL_API = (
  import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1'
).replace(/\/+$/, '');

/** Origen de la API para resolver `fotoUrl` relativa (`/uploads/...`). */
export const URL_ORIGEN_API = (() => {
  try {
    return new URL(URL_API).origin;
  } catch {
    return URL_API;
  }
})();

const NOMBRE_CANDADO = 'revita-refresco';

let promesaRefresco: Promise<string> | null = null;
let colaMutex: Promise<void> = Promise.resolve();

function ejecutarConMutex<T>(tarea: () => Promise<T>): Promise<T> {
  const resultado = colaMutex.then(tarea, tarea);
  colaMutex = resultado.then(
    () => undefined,
    () => undefined,
  );
  return resultado;
}

async function conCandado<T>(tarea: () => Promise<T>): Promise<T> {
  const locks = typeof navigator !== 'undefined' ? navigator.locks : undefined;
  if (locks && typeof locks.request === 'function') {
    return locks.request(NOMBRE_CANDADO, () => tarea());
  }
  return ejecutarConMutex(tarea);
}

function extraerMensajeError(texto: string): string | null {
  if (!texto.trim()) return null;
  try {
    const datos: unknown = JSON.parse(texto);
    if (typeof datos === 'object' && datos !== null && 'error' in datos) {
      const mensaje = (datos as { error?: unknown }).error;
      if (typeof mensaje === 'string' && mensaje.trim() !== '') return mensaje;
    }
  } catch {
    // Respuesta no JSON.
  }
  return null;
}

async function rotarTokens(): Promise<string> {
  const refreshToken = obtenerRefreshToken();
  if (!refreshToken) {
    throw new Error('No hay una sesión activa para renovar.');
  }

  let respuesta: Response;
  try {
    respuesta = await fetch(`${URL_API}/auth/refresh`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ refreshToken }),
    });
  } catch {
    throw new Error('No se pudo conectar con el servidor para renovar la sesión.');
  }

  const texto = await respuesta.text();
  if (!respuesta.ok) {
    throw new Error(
      extraerMensajeError(texto) ?? 'Token de actualización inválido o expirado.',
    );
  }

  let datos: unknown;
  try {
    datos = JSON.parse(texto);
  } catch {
    throw new Error('La respuesta del servidor no es válida.');
  }
  if (typeof datos !== 'object' || datos === null) {
    throw new Error('La respuesta del servidor no es válida.');
  }
  const { accessToken, refreshToken: nuevoRefreshToken } = datos as {
    accessToken?: unknown;
    refreshToken?: unknown;
  };
  if (
    typeof accessToken !== 'string' ||
    accessToken.trim() === '' ||
    typeof nuevoRefreshToken !== 'string' ||
    nuevoRefreshToken.trim() === ''
  ) {
    throw new Error('La respuesta del servidor no es válida.');
  }

  // No sobrescribir si la sesión cambió mientras el refresh estaba en vuelo
  // (logout, o un login nuevo guardó otros tokens). Evita "resucitar" una sesión vieja.
  const refreshActual = obtenerRefreshToken();
  if (refreshActual === null || refreshActual !== refreshToken) {
    return accessToken;
  }

  guardarTokens(accessToken, nuevoRefreshToken);
  return accessToken;
}

async function ejecutarRefresco(): Promise<string> {
  try {
    return await conCandado(rotarTokens);
  } catch (error) {
    limpiarTokens();
    emitirEventoSesion('cierreSesion', { motivo: 'expirada' });
    throw error instanceof Error ? error : new Error('La sesión ha expirado.');
  }
}

/** Devuelve el access token nuevo; las llamadas concurrentes comparten el intento. */
export function refrescarAccessToken(): Promise<string> {
  if (promesaRefresco === null) {
    promesaRefresco = ejecutarRefresco().finally(() => {
      promesaRefresco = null;
    });
  }
  return promesaRefresco;
}
