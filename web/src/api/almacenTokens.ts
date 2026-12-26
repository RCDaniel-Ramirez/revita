/**
 * Almacén de tokens de sesión.
 * - Access token: solo en memoria (nunca en localStorage/sessionStorage).
 * - Refresh token: en localStorage (`revita.sesion.refresh`) como única fuente
 *   de verdad compartida entre pestañas (trade-off XSS documentado en el plan).
 */

export const CLAVE_REFRESH_TOKEN = 'revita.sesion.refresh';

let accessTokenEnMemoria: string | null = null;

const obtenerAlmacenamiento = (): Storage | null => {
  try {
    if (typeof globalThis.localStorage === 'undefined') return null;
    return globalThis.localStorage;
  } catch {
    return null;
  }
};

export function obtenerAccessToken(): string | null {
  return accessTokenEnMemoria;
}

export function guardarAccessToken(token: string): void {
  accessTokenEnMemoria = token;
}

export function limpiarAccessToken(): void {
  accessTokenEnMemoria = null;
}

export function obtenerRefreshToken(): string | null {
  const almacenamiento = obtenerAlmacenamiento();
  if (!almacenamiento) return null;
  try {
    const valor = almacenamiento.getItem(CLAVE_REFRESH_TOKEN);
    return valor !== null && valor.trim() !== '' ? valor : null;
  } catch {
    return null;
  }
}

export function guardarRefreshToken(token: string): void {
  const almacenamiento = obtenerAlmacenamiento();
  if (!almacenamiento) return;
  try {
    almacenamiento.setItem(CLAVE_REFRESH_TOKEN, token);
  } catch {
    // Sin localStorage (modo privado con cuota llena): la sesión sigue en memoria.
  }
}

export function guardarTokens(accessToken: string, refreshToken: string): void {
  guardarAccessToken(accessToken);
  guardarRefreshToken(refreshToken);
}

export function limpiarTokens(): void {
  limpiarAccessToken();
  const almacenamiento = obtenerAlmacenamiento();
  if (!almacenamiento) return;
  try {
    almacenamiento.removeItem(CLAVE_REFRESH_TOKEN);
  } catch {
    // Nada más que limpiar.
  }
}
