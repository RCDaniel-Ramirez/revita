import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  suscribirEventoSesion,
  type MotivoCierreSesion,
} from '../sesion/eventos';
import {
  guardarRefreshToken,
  guardarTokens,
  limpiarTokens,
  obtenerAccessToken,
  obtenerRefreshToken,
} from './almacenTokens';
import { ErrorApi, MENSAJE_RATE_LIMIT, solicitarApi } from './clienteHttp';

const respuestaJson = (estado: number, cuerpo: unknown): Response =>
  ({
    ok: estado >= 200 && estado < 300,
    status: estado,
    text: async () => JSON.stringify(cuerpo),
  }) as unknown as Response;

const respuestaTexto = (estado: number, texto: string): Response =>
  ({
    ok: estado >= 200 && estado < 300,
    status: estado,
    text: async () => texto,
  }) as unknown as Response;

const REFRESH_INICIAL = 'refresh-inicial-1234567890';

describe('clienteHttp', () => {
  beforeEach(() => {
    limpiarTokens();
    localStorage.clear();
  });

  afterEach(() => {
    limpiarTokens();
    vi.unstubAllGlobals();
  });

  it('N peticiones concurrentes con 401 disparan un solo POST /auth/refresh y reintentan', async () => {
    guardarTokens('access-viejo', REFRESH_INICIAL);
    let llamadasRefresco = 0;
    let llamadasRecurso = 0;

    const fetchSimulado = vi.fn(
      async (entrada: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
        const url = String(entrada);
        if (url.endsWith('/auth/refresh')) {
          llamadasRefresco += 1;
          expect(init?.method).toBe('POST');
          return respuestaJson(200, {
            accessToken: 'access-nuevo',
            refreshToken: 'refresh-rotado-1234567890',
          });
        }
        llamadasRecurso += 1;
        const cabeceras = (init?.headers ?? {}) as Record<string, string>;
        if (cabeceras.Authorization === 'Bearer access-nuevo') {
          return respuestaJson(200, { ok: true });
        }
        return respuestaJson(401, { error: 'Token inválido o expirado.' });
      },
    );
    vi.stubGlobal('fetch', fetchSimulado);

    const resultados = await Promise.all(
      Array.from({ length: 6 }, () =>
        solicitarApi<{ ok: boolean }>('/puntos', { parametros: { page: 1 } }),
      ),
    );

    expect(resultados.every((resultado) => resultado.ok)).toBe(true);
    expect(llamadasRefresco).toBe(1);
    expect(llamadasRecurso).toBe(12);
    expect(obtenerAccessToken()).toBe('access-nuevo');
    expect(obtenerRefreshToken()).toBe('refresh-rotado-1234567890');
  });

  it('si el refresco falla limpia los tokens y emite cierre de sesión', async () => {
    guardarTokens('access-viejo', REFRESH_INICIAL);
    let llamadasRefresco = 0;
    const motivos: MotivoCierreSesion[] = [];
    const desuscribir = suscribirEventoSesion('cierreSesion', (detalle) => {
      motivos.push(detalle.motivo);
    });

    vi.stubGlobal(
      'fetch',
      vi.fn(async (entrada: RequestInfo | URL): Promise<Response> => {
        const url = String(entrada);
        if (url.endsWith('/auth/refresh')) {
          llamadasRefresco += 1;
          return respuestaJson(401, {
            error: 'Token de actualización inválido o expirado.',
          });
        }
        return respuestaJson(401, { error: 'Token inválido o expirado.' });
      }),
    );

    const resultados = await Promise.allSettled(
      Array.from({ length: 4 }, () => solicitarApi('/puntos')),
    );
    desuscribir();

    expect(llamadasRefresco).toBe(1);
    expect(resultados).toHaveLength(4);
    for (const resultado of resultados) {
      expect(resultado.status).toBe('rejected');
      if (resultado.status === 'rejected') {
        const error = resultado.reason as unknown;
        expect(error).toBeInstanceOf(ErrorApi);
        expect((error as ErrorApi).estado).toBe(401);
        expect((error as ErrorApi).message).toBe(
          'Token de actualización inválido o expirado.',
        );
      }
    }
    expect(motivos).toEqual(['expirada']);
    expect(obtenerAccessToken()).toBeNull();
    expect(obtenerRefreshToken()).toBeNull();
    expect(localStorage.getItem('revita.sesion.refresh')).toBeNull();
  });

  it('no intenta refrescar en las rutas de autenticación', async () => {
    guardarRefreshToken(REFRESH_INICIAL);
    const fetchSimulado = vi.fn(
      async (_entrada: RequestInfo | URL, _init?: RequestInit): Promise<Response> =>
        respuestaJson(401, { error: 'Credenciales inválidas.' }),
    );
    vi.stubGlobal('fetch', fetchSimulado);

    await expect(
      solicitarApi('/auth/login', {
        metodo: 'POST',
        cuerpo: { correo: 'persona@ejemplo.com', password: 'Clave1234' },
        autenticada: false,
      }),
    ).rejects.toMatchObject({ estado: 401, message: 'Credenciales inválidas.' });

    expect(fetchSimulado).toHaveBeenCalledTimes(1);
    const urlLlamada = String(fetchSimulado.mock.calls[0]?.[0]);
    expect(urlLlamada).not.toContain('/auth/refresh');
    expect(obtenerRefreshToken()).toBe(REFRESH_INICIAL);
  });

  it('traduce el 429 en texto plano al mensaje fijo de rate limit', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (): Promise<Response> =>
        respuestaTexto(429, 'Too many requests, please try again later.'),
      ),
    );

    await expect(
      solicitarApi('/tablero/publico', { autenticada: false }),
    ).rejects.toMatchObject({
      message: MENSAJE_RATE_LIMIT,
      estado: 429,
      esRateLimit: true,
    });
  });

  it('un 403 de revalidación de actor limpia la sesión y emite cierre', async () => {
    guardarTokens('access-vigente', REFRESH_INICIAL);
    const motivos: MotivoCierreSesion[] = [];
    const desuscribir = suscribirEventoSesion('cierreSesion', (detalle) => {
      motivos.push(detalle.motivo);
    });
    vi.stubGlobal(
      'fetch',
      vi.fn(async (): Promise<Response> =>
        respuestaJson(403, { error: 'No tiene permisos para realizar esta acción.' }),
      ),
    );

    await expect(solicitarApi('/reportes/mios')).rejects.toMatchObject({
      estado: 403,
      message: 'No tiene permisos para realizar esta acción.',
    });
    desuscribir();

    expect(motivos).toEqual(['revalidacion']);
    expect(obtenerAccessToken()).toBeNull();
    expect(obtenerRefreshToken()).toBeNull();
  });

  it('un 403 de permisos no cierra sesión si /auth/me confirma que la sesión sigue válida (regresión ADMIN)', async () => {
    guardarTokens('access-admin', REFRESH_INICIAL);
    const motivos: MotivoCierreSesion[] = [];
    const desuscribir = suscribirEventoSesion('cierreSesion', (detalle) => {
      motivos.push(detalle.motivo);
    });
    vi.stubGlobal(
      'fetch',
      vi.fn(async (entrada: RequestInfo | URL): Promise<Response> => {
        const url = String(entrada);
        if (url.endsWith('/auth/me')) {
          return respuestaJson(200, { usuario: { id: 'admin-1', rol: 'ADMIN' } });
        }
        return respuestaJson(403, { error: 'No tiene permisos para realizar esta acción.' });
      }),
    );

    await expect(solicitarApi('/admin/usuarios', { parametros: { page: 1, limit: 20 } })).rejects.toMatchObject({
      estado: 403,
      message: 'No tiene permisos para realizar esta acción.',
    });
    desuscribir();

    expect(motivos).toEqual([]);
    expect(obtenerAccessToken()).toBe('access-admin');
    expect(obtenerRefreshToken()).toBe(REFRESH_INICIAL);
  });
});
