import { emitirEventoSesion } from '../sesion/eventos';
import {
  limpiarTokens,
  obtenerAccessToken,
  obtenerRefreshToken,
} from './almacenTokens';
import { URL_API, URL_ORIGEN_API, refrescarAccessToken } from './refresco';

/**
 * Cliente HTTP único hacia `/api/v1`.
 *
 * - Access token solo en memoria enviado como `Bearer`.
 * - Ante un 401 renueva la sesión (single-flight + candado en `refresco.ts`) y
 *   reintenta UNA sola vez; nunca renueva en login, registro, refresh ni logout.
 * - Los errores llegan como `{ error }`; el 429 de express-rate-limit responde
 *   texto plano y se traduce al mensaje fijo de `DISENO.md` §5.8.
 * - Un 403 de `revalidarActorActivo` (cuenta desactivada o rol cambiado) limpia
 *   la sesión local y emite `cierreSesion` con motivo `revalidacion`.
 */

export const MENSAJE_RATE_LIMIT =
  'Demasiadas solicitudes. Espere unos minutos y vuelva a intentarlo.';

const MENSAJE_SIN_PERMISOS = 'No tiene permisos para realizar esta acción.';
const MENSAJE_SIN_CONEXION =
  'No se pudo conectar con el servidor. Verifique su conexión e inténtelo de nuevo.';
const MENSAJE_RESPUESTA_INVALIDA = 'La respuesta del servidor no es válida.';

const RUTAS_SIN_REFRESCO = [
  '/auth/login',
  '/auth/register',
  '/auth/refresh',
  '/auth/logout',
];

const RUTAS_CON_REVALIDACION = ['/reportes', '/puntos', '/admin', '/recolecciones'];

export type MetodoHttp = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';

export type ParametrosConsulta = Record<
  string,
  string | number | boolean | null | undefined
>;

export interface OpcionesPeticion {
  metodo?: MetodoHttp;
  /** Cuerpo serializado como JSON. */
  cuerpo?: unknown;
  /** Cuerpo multipart (no se fija `Content-Type` para dejar el boundary al navegador). */
  formulario?: FormData;
  parametros?: ParametrosConsulta;
  /** Por defecto `true`. Las rutas públicas deben pasar `false`. */
  autenticada?: boolean;
  senal?: AbortSignal;
  cabeceras?: Record<string, string>;
}

interface OpcionesErrorApi {
  estado: number;
  esRateLimit?: boolean;
  esErrorRed?: boolean;
}

/** Error uniforme de la capa API con el mensaje listo para mostrar. */
export class ErrorApi extends Error {
  readonly estado: number;
  readonly esRateLimit: boolean;
  readonly esErrorRed: boolean;

  constructor(mensaje: string, opciones: OpcionesErrorApi) {
    super(mensaje);
    this.name = 'ErrorApi';
    this.estado = opciones.estado;
    this.esRateLimit = opciones.esRateLimit ?? opciones.estado === 429;
    this.esErrorRed = opciones.esErrorRed ?? false;
  }
}

export function esErrorApi(error: unknown): error is ErrorApi {
  return error instanceof ErrorApi;
}

export function mensajeDeError(
  error: unknown,
  respaldo = 'Ocurrió un error inesperado.',
): string {
  if (error instanceof Error && error.message.trim() !== '') return error.message;
  return respaldo;
}

/**
 * Resuelve `fotoUrl` relativa (`/uploads/...`) contra el origen de la API.
 * Las URL absolutas (`http(s)`, `data:`, `blob:`) se devuelven tal cual.
 */
export function resolverUrlArchivo(url: string | null | undefined): string {
  if (url === null || url === undefined) return '';
  const limpia = url.trim();
  if (limpia === '') return '';
  if (
    /^(https?:)?\/\//i.test(limpia) ||
    limpia.startsWith('data:') ||
    limpia.startsWith('blob:')
  ) {
    return limpia;
  }
  const ruta = limpia.startsWith('/') ? limpia : `/${limpia}`;
  return `${URL_ORIGEN_API}${ruta}`;
}

const normalizarRuta = (ruta: string): string =>
  ruta.startsWith('/') ? ruta : `/${ruta}`;

function construirUrl(ruta: string, parametros?: ParametrosConsulta): string {
  const url = new URL(`${URL_API}${normalizarRuta(ruta)}`);
  if (parametros) {
    for (const [clave, valor] of Object.entries(parametros)) {
      if (valor === undefined || valor === null) continue;
      const texto = String(valor);
      if (texto.trim() === '') continue;
      url.searchParams.append(clave, texto);
    }
  }
  return url.toString();
}

function extraerMensajeError(texto: string): string | null {
  if (texto.trim() === '') return null;
  try {
    const datos: unknown = JSON.parse(texto);
    if (typeof datos === 'object' && datos !== null && 'error' in datos) {
      const mensaje = (datos as { error?: unknown }).error;
      if (typeof mensaje === 'string' && mensaje.trim() !== '') return mensaje;
    }
  } catch {
    // Respuesta en texto plano (p. ej. el 429 de express-rate-limit).
  }
  return null;
}

function esErrorAbortado(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'name' in error &&
    (error as { name?: unknown }).name === 'AbortError'
  );
}

async function laSesionSigueValida(): Promise<boolean> {
  const token = obtenerAccessToken();
  if (token === null) return false;
  try {
    const respuesta = await fetch(`${URL_API}/auth/me`, {
      method: 'GET',
      headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
    });
    return respuesta.ok;
  } catch {
    // Sin conexión no podemos confirmar invalidación; no cerrar sesión por error de red.
    return true;
  }
}

async function procesarRespuesta<T>(
  respuesta: Response,
  contexto: { autenticada: boolean; esRutaRevalidada: boolean },
): Promise<T> {
  const estado = respuesta.status;
  if (estado === 204) return undefined as T;

  const texto = await respuesta.text();

  if (!respuesta.ok) {
    const mensaje =
      extraerMensajeError(texto) ??
      (estado === 429
        ? MENSAJE_RATE_LIMIT
        : 'No se pudo completar la solicitud. Inténtelo de nuevo.');

    if (
      estado === 403 &&
      contexto.autenticada &&
      contexto.esRutaRevalidada &&
      mensaje === MENSAJE_SIN_PERMISOS
    ) {
      // El backend usa el mismo mensaje para "sin permisos" y para
      // "actor desactivado/rol cambiado" (revalidarActorActivo).
      // Confirmamos con /auth/me: solo cerramos sesión si la sesión ya no es válida.
      const sesionValida = await laSesionSigueValida();
      if (!sesionValida) {
        limpiarTokens();
        emitirEventoSesion('cierreSesion', { motivo: 'revalidacion' });
      }
    }

    throw new ErrorApi(mensaje, { estado, esRateLimit: estado === 429 });
  }

  if (texto.trim() === '') return undefined as T;

  try {
    return JSON.parse(texto) as T;
  } catch {
    throw new ErrorApi(MENSAJE_RESPUESTA_INVALIDA, { estado });
  }
}

/** Realiza una petición a la API y devuelve el cuerpo JSON ya parseado. */
export async function solicitarApi<T>(
  ruta: string,
  opciones: OpcionesPeticion = {},
): Promise<T> {
  const autenticada = opciones.autenticada ?? true;
  const rutaBase = normalizarRuta(ruta).split('?')[0] ?? '';
  const esRutaRevalidada = RUTAS_CON_REVALIDACION.some(
    (prefijo) => rutaBase === prefijo || rutaBase.startsWith(`${prefijo}/`),
  );
  const puedeRefrescar = autenticada && !RUTAS_SIN_REFRESCO.includes(rutaBase);

  let yaSeRenovo = false;

  const ejecutar = async (): Promise<Response> => {
    const cabeceras: Record<string, string> = {
      Accept: 'application/json',
      ...opciones.cabeceras,
    };
    let cuerpo: BodyInit | undefined;
    if (opciones.formulario !== undefined) {
      cuerpo = opciones.formulario;
    } else if (opciones.cuerpo !== undefined) {
      cabeceras['Content-Type'] = 'application/json';
      cuerpo = JSON.stringify(opciones.cuerpo);
    }
    if (autenticada) {
      const token = obtenerAccessToken();
      if (token !== null) cabeceras.Authorization = `Bearer ${token}`;
    }

    const init: RequestInit = {
      method: opciones.metodo ?? 'GET',
      headers: cabeceras,
    };
    if (cuerpo !== undefined) init.body = cuerpo;
    if (opciones.senal !== undefined) init.signal = opciones.senal;

    try {
      return await fetch(construirUrl(ruta, opciones.parametros), init);
    } catch (error) {
      if (esErrorAbortado(error)) throw error;
      throw new ErrorApi(MENSAJE_SIN_CONEXION, { estado: 0, esErrorRed: true });
    }
  };

  for (;;) {
    // Tras recargar la página el access token vive solo en memoria: si hay
    // refresh token guardado se renueva antes de gastar una petición con 401.
    if (
      autenticada &&
      !yaSeRenovo &&
      puedeRefrescar &&
      obtenerAccessToken() === null &&
      obtenerRefreshToken() !== null
    ) {
      yaSeRenovo = true;
      try {
        await refrescarAccessToken();
      } catch (error) {
        throw new ErrorApi(mensajeDeError(error), { estado: 401 });
      }
    }

    const respuesta = await ejecutar();

    if (
      respuesta.status === 401 &&
      puedeRefrescar &&
      !yaSeRenovo &&
      obtenerRefreshToken() !== null
    ) {
      yaSeRenovo = true;
      try {
        await refrescarAccessToken();
      } catch (error) {
        throw new ErrorApi(mensajeDeError(error), { estado: 401 });
      }
      continue;
    }

    return procesarRespuesta<T>(respuesta, { autenticada, esRutaRevalidada });
  }
}
