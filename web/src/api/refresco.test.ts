import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { guardarTokens, limpiarTokens, obtenerAccessToken, obtenerRefreshToken } from './almacenTokens';
import { refrescarAccessToken } from './refresco';

const respuestaJson = (estado: number, cuerpo: unknown): Response =>
  ({ ok: estado >= 200 && estado < 300, status: estado, text: async () => JSON.stringify(cuerpo) }) as unknown as Response;

describe('refresco de sesión', () => {
  beforeEach(() => {
    limpiarTokens();
    localStorage.clear();
  });
  afterEach(() => {
    limpiarTokens();
    vi.unstubAllGlobals();
  });

  it('no sobrescribe tokens si la sesión cambió durante el refresh (regresión logout/login)', async () => {
    guardarTokens('access-viejo', 'refresh-gestor');

    let resolverFetch!: (r: Response) => void;
    const fetchPendiente = new Promise<Response>((resolve) => { resolverFetch = resolve; });
    vi.stubGlobal('fetch', vi.fn(() => fetchPendiente));

    const promesa = refrescarAccessToken();
    // Deja que rotarTokens lea el refresh original y quede esperando el fetch.
    await Promise.resolve();
    await Promise.resolve();

    // Simula logout + login como otro usuario mientras el refresh está en vuelo.
    guardarTokens('access-admin', 'refresh-admin');

    resolverFetch(respuestaJson(200, { accessToken: 'access-gestor-rotado', refreshToken: 'refresh-gestor-rotado' }));
    const tokenDevuelto = await promesa;

    // Devuelve el token refrescado al caller, pero NO pisa la sesión nueva.
    expect(tokenDevuelto).toBe('access-gestor-rotado');
    expect(obtenerAccessToken()).toBe('access-admin');
    expect(obtenerRefreshToken()).toBe('refresh-admin');
  });
});
