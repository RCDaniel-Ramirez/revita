import { StrictMode } from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { guardarTokens, limpiarTokens } from '../api/almacenTokens';
import type { Rol } from '../api/tipos';
import { RutaPorRol } from './RutaPorRol';
import { RutaPrivada } from './RutaPrivada';
import { RutaPublica } from './RutaPublica';
import { SesionProvider } from './SesionContexto';

const REFRESH = 'refresh-inicial-1234567890';

const usuarioDePrueba = (rol: Rol) => ({
  id: '11111111-1111-4111-8111-111111111111',
  nombre: 'Persona Prueba',
  correo: 'persona@ejemplo.com',
  telefono: '3001234567',
  rol,
  barrioId: 1,
  saldoPuntos: 0,
  activo: true,
  fechaRegistro: '2026-01-01T00:00:00.000Z',
});

const respuestaJson = (estado: number, cuerpo: unknown): Response =>
  ({
    ok: estado >= 200 && estado < 300,
    status: estado,
    text: async () => JSON.stringify(cuerpo),
  }) as unknown as Response;

type EntradaInicial = string | { pathname: string; state?: unknown };

function montar(rol: Rol | null, rutaInicial: EntradaInicial) {
  let fetchSimulado: ReturnType<typeof vi.fn> | null = null;
  if (rol !== null) {
    guardarTokens('access-vigente', REFRESH);
    fetchSimulado = vi.fn(
      async (entrada: RequestInfo | URL): Promise<Response> => {
        const url = String(entrada);
        if (url.endsWith('/auth/me')) {
          return respuestaJson(200, { usuario: usuarioDePrueba(rol) });
        }
        return respuestaJson(404, { error: 'Ruta no encontrada.' });
      },
    );
    vi.stubGlobal('fetch', fetchSimulado);
  }

  const router = createMemoryRouter(
    [
      { path: '/', element: <h1>Tablero</h1> },
      {
        path: '/login',
        element: (
          <RutaPublica>
            <h1>Ingresar</h1>
          </RutaPublica>
        ),
      },
      {
        path: '/reportes',
        element: (
          <RutaPorRol roles={['CIUDADANO']}>
            <h1>Mis reportes</h1>
          </RutaPorRol>
        ),
      },
      {
        path: '/recolecciones',
        element: (
          <RutaPorRol roles={['GESTOR', 'ADMIN']}>
            <h1>Recolecciones</h1>
          </RutaPorRol>
        ),
      },
      {
        path: '/admin/usuarios',
        element: (
          <RutaPorRol roles={['ADMIN']}>
            <h1>Usuarios admin</h1>
          </RutaPorRol>
        ),
      },
      {
        path: '/perfil',
        element: (
          <RutaPrivada>
            <h1>Mi perfil</h1>
          </RutaPrivada>
        ),
      },
      {
        path: '/sin-acceso',
        element: (
          <RutaPrivada>
            <h1>Módulo de escritorio</h1>
          </RutaPrivada>
        ),
      },
    ],
    { initialEntries: [rutaInicial] },
  );

  render(
    <StrictMode>
      <SesionProvider>
        <RouterProvider router={router} />
      </SesionProvider>
    </StrictMode>,
  );

  return { router, fetchSimulado };
}

describe('guardas de sesión y rol', () => {
  beforeEach(() => {
    limpiarTokens();
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    limpiarTokens();
    vi.unstubAllGlobals();
  });

  it('sin sesión, una ruta privada redirige a /login guardando el destino', async () => {
    const { router } = montar(null, '/reportes');

    expect(await screen.findByRole('heading', { name: 'Ingresar' })).toBeDefined();
    expect(router.state.location.pathname).toBe('/login');
    expect(router.state.location.state).toEqual({ desde: '/reportes' });
  });

  it('un GESTOR en una ruta ciudadana es redirigido a /sin-acceso', async () => {
    const { router, fetchSimulado } = montar('GESTOR', '/reportes');

    expect(await screen.findByRole('heading', { name: 'Módulo de escritorio' })).toBeDefined();
    expect(router.state.location.pathname).toBe('/sin-acceso');
    // StrictMode monta dos veces, pero el bootstrap se comparte: un solo /auth/me.
    expect(fetchSimulado).toHaveBeenCalledTimes(1);
  });

  it('un CIUDADANO accede a /reportes y a /login se le redirige a /reportes', async () => {
    const { router } = montar('CIUDADANO', '/reportes');

    expect(await screen.findByRole('heading', { name: 'Mis reportes' })).toBeDefined();
    expect(router.state.location.pathname).toBe('/reportes');
  });

  it('un CIUDADANO con sesión que abre /login vuelve a su destino pendiente', async () => {
    const { router } = montar('CIUDADANO', {
      pathname: '/login',
      state: { desde: '/perfil' },
    });

    expect(await screen.findByRole('heading', { name: 'Mi perfil' })).toBeDefined();
    expect(router.state.location.pathname).toBe('/perfil');
  });

  it('un CIUDADANO con sesión que abre /login sin destino va a /reportes', async () => {
    const { router } = montar('CIUDADANO', '/login');

    expect(await screen.findByRole('heading', { name: 'Mis reportes' })).toBeDefined();
    expect(router.state.location.pathname).toBe('/reportes');
  });

  it('un GESTOR con sesión accede a /recolecciones y /login lo redirige allí', async () => {
    const { router } = montar('GESTOR', '/recolecciones');
    expect(await screen.findByRole('heading', { name: 'Recolecciones' })).toBeDefined();
    expect(router.state.location.pathname).toBe('/recolecciones');
  });

  it('un GESTOR que abre /login sin destino va a /recolecciones', async () => {
    const { router } = montar('GESTOR', '/login');
    expect(await screen.findByRole('heading', { name: 'Recolecciones' })).toBeDefined();
    expect(router.state.location.pathname).toBe('/recolecciones');
  });

  it('un ADMIN que abre /login sin destino va a /admin/usuarios', async () => {
    const { router } = montar('ADMIN', '/login');
    expect(await screen.findByRole('heading', { name: 'Usuarios admin' })).toBeDefined();
    expect(router.state.location.pathname).toBe('/admin/usuarios');
  });
});
