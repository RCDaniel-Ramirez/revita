import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  guardarTokens,
  limpiarTokens,
  obtenerRefreshToken,
} from '../../api/almacenTokens';
import { ErrorApi, MENSAJE_RATE_LIMIT } from '../../api/clienteHttp';
import type { BarrioPublico, Rol, UsuarioPublico } from '../../api/tipos';
import {
  SesionContexto,
  SesionProvider,
  type ValorSesion,
} from '../../sesion/SesionContexto';
import { RutaPrivada } from '../../sesion/RutaPrivada';
import { RutaPublica } from '../../sesion/RutaPublica';
import { consumirMotivoCierreSesion } from '../../sesion/eventos';
import { LoginPagina } from '../publicas/LoginPagina';
import { PerfilPagina } from './PerfilPagina';

const BARRIOS: BarrioPublico[] = [
  { id: 1, nombre: 'Barrio Norte', activo: true },
  { id: 2, nombre: 'Barrio Sur', activo: true },
];

const respuestaJson = (estado: number, cuerpo: unknown): Response =>
  ({
    ok: estado >= 200 && estado < 300,
    status: estado,
    text: async () => JSON.stringify(cuerpo),
  }) as unknown as Response;

function usuarioDePrueba(
  rol: Rol = 'CIUDADANO',
  cambios: Partial<UsuarioPublico> = {},
): UsuarioPublico {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    nombre: 'Persona Prueba',
    correo: 'persona@ejemplo.com',
    telefono: '3001234567',
    rol,
    barrioId: 1,
    saldoPuntos: 0,
    activo: true,
    fechaRegistro: '2026-01-01T00:00:00.000Z',
    ...cambios,
  };
}

function crearValorSesion(cambios: Partial<ValorSesion> = {}): ValorSesion {
  const usuario = usuarioDePrueba('CIUDADANO');
  return {
    usuario,
    cargando: false,
    iniciarSesion: vi.fn(async () => usuario),
    registrarCuenta: vi.fn(async () => usuario),
    cerrarSesion: vi.fn(async () => {}),
    cerrarSesionLocal: vi.fn(),
    actualizarPerfil: vi.fn(async () => usuario),
    ...cambios,
  };
}

function instalarFetchBarrios(): void {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (entrada: RequestInfo | URL): Promise<Response> => {
      const url = String(entrada);
      if (url.includes('/catalogo/barrios')) {
        return respuestaJson(200, { items: BARRIOS });
      }
      return respuestaJson(404, { error: 'Ruta no encontrada.' });
    }),
  );
}

function montar(opciones: { valor?: ValorSesion } = {}) {
  const valor = opciones.valor ?? crearValorSesion();
  const router = createMemoryRouter(
    [
      { path: '/perfil', element: <PerfilPagina /> },
      { path: '/login', element: <h1>Ingresar</h1> },
      { path: '/', element: <h1>Tablero</h1> },
    ],
    { initialEntries: ['/perfil'] },
  );

  render(
    <SesionContexto.Provider value={valor}>
      <RouterProvider router={router} />
    </SesionContexto.Provider>,
  );

  return { router, valor };
}

function llenarPassword(actual: string, nueva: string, confirmar: string): void {
  fireEvent.change(screen.getByLabelText('Contraseña actual'), {
    target: { value: actual },
  });
  fireEvent.change(screen.getByLabelText('Nueva contraseña'), {
    target: { value: nueva },
  });
  fireEvent.change(screen.getByLabelText('Confirmar nueva contraseña'), {
    target: { value: confirmar },
  });
}

beforeEach(() => {
  consumirMotivoCierreSesion();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  consumirMotivoCierreSesion();
});

describe('PerfilPagina (/perfil)', () => {
  it('muestra correo y rol no editables, precarga los datos y permite cerrar sesión', async () => {
    instalarFetchBarrios();
    const cerrarSesion = vi.fn(async () => {});
    montar({ valor: crearValorSesion({ cerrarSesion }) });
    const main = screen.getByRole('main');

    expect(
      screen.getByRole('heading', { name: 'Mi perfil' }),
    ).toBeDefined();
    expect(within(main).getByText('persona@ejemplo.com')).toBeDefined();
    expect(within(main).getByText('CIUDADANO')).toBeDefined();
    expect(screen.queryByLabelText('Correo')).toBeNull();
    expect((screen.getByLabelText('Nombre') as HTMLInputElement).value).toBe(
      'Persona Prueba',
    );
    expect((screen.getByLabelText('Teléfono') as HTMLInputElement).value).toBe(
      '3001234567',
    );
    expect(
      screen.getByText(
        'Al cambiar la contraseña, se cerrará la sesión en todos los dispositivos.',
      ),
    ).toBeDefined();

    expect(
      await screen.findByRole('option', { name: 'Barrio Norte' }),
    ).toBeDefined();
    expect((screen.getByLabelText('Barrio') as HTMLSelectElement).value).toBe(
      '1',
    );

    fireEvent.click(
      within(main).getByRole('button', { name: 'Cerrar sesión' }),
    );
    expect(cerrarSesion).toHaveBeenCalledTimes(1);
  });

  it('actualiza nombre, teléfono y barrio y muestra "Perfil actualizado."', async () => {
    instalarFetchBarrios();
    const actualizado = usuarioDePrueba('CIUDADANO', {
      nombre: 'Persona Actualizada',
      telefono: '3009998888',
      barrioId: 2,
    });
    const actualizarPerfil = vi.fn(async () => actualizado);
    montar({ valor: crearValorSesion({ actualizarPerfil }) });
    await screen.findByRole('option', { name: 'Barrio Sur' });

    fireEvent.change(screen.getByLabelText('Nombre'), {
      target: { value: 'Persona Actualizada' },
    });
    fireEvent.change(screen.getByLabelText('Teléfono'), {
      target: { value: '3009998888' },
    });
    fireEvent.change(screen.getByLabelText('Barrio'), {
      target: { value: '2' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(await screen.findByText('Perfil actualizado.')).toBeDefined();
    expect(actualizarPerfil).toHaveBeenCalledWith({
      nombre: 'Persona Actualizada',
      telefono: '3009998888',
      barrioId: 2,
    });
    expect((screen.getByLabelText('Nombre') as HTMLInputElement).value).toBe(
      'Persona Actualizada',
    );
    expect((screen.getByLabelText('Barrio') as HTMLSelectElement).value).toBe(
      '2',
    );
  });

  it('exige al menos un campo al guardar los datos personales sin cambios', async () => {
    instalarFetchBarrios();
    const actualizarPerfil = vi.fn(async () => usuarioDePrueba());
    montar({ valor: crearValorSesion({ actualizarPerfil }) });
    await screen.findByRole('option', { name: 'Barrio Norte' });

    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(
      screen.getByText(
        'Debe indicar al menos un campo para actualizar el perfil.',
      ),
    ).toBeDefined();
    expect(actualizarPerfil).not.toHaveBeenCalled();
  });

  it('muestra el mensaje fijo de rate limit al guardar datos (429)', async () => {
    instalarFetchBarrios();
    const actualizarPerfil = vi.fn(async () => {
      throw new ErrorApi('Texto plano del limitador.', { estado: 429 });
    });
    montar({ valor: crearValorSesion({ actualizarPerfil }) });
    await screen.findByRole('option', { name: 'Barrio Norte' });

    fireEvent.change(screen.getByLabelText('Nombre'), {
      target: { value: 'Otro Nombre' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(await screen.findByText(MENSAJE_RATE_LIMIT)).toBeDefined();
  });

  it('valida la pareja de contraseña y la confirmación local antes de abrir el diálogo', async () => {
    instalarFetchBarrios();
    const actualizarPerfil = vi.fn(async () => usuarioDePrueba());
    montar({ valor: crearValorSesion({ actualizarPerfil }) });
    await screen.findByRole('option', { name: 'Barrio Norte' });

    // Nueva contraseña sin la actual.
    fireEvent.change(screen.getByLabelText('Nueva contraseña'), {
      target: { value: 'nuevaClave1' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Cambiar contraseña' }));
    expect(
      screen.getByText('Debe indicar la contraseña actual para cambiarla.'),
    ).toBeDefined();
    expect(screen.queryByRole('dialog')).toBeNull();

    // Confirmación distinta de la nueva contraseña.
    fireEvent.change(screen.getByLabelText('Contraseña actual'), {
      target: { value: 'actualClave1' },
    });
    fireEvent.change(screen.getByLabelText('Confirmar nueva contraseña'), {
      target: { value: 'diferente1' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Cambiar contraseña' }));
    expect(
      screen.getByText('La confirmación de la nueva contraseña no coincide.'),
    ).toBeDefined();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(actualizarPerfil).not.toHaveBeenCalled();
  });

  it('cambia la contraseña tras confirmar, cierra la sesión local y redirige a /login', async () => {
    instalarFetchBarrios();
    const actualizarPerfil = vi.fn(async () => usuarioDePrueba());
    const cerrarSesionLocal = vi.fn();
    const { router } = montar({
      valor: crearValorSesion({ actualizarPerfil, cerrarSesionLocal }),
    });
    await screen.findByRole('option', { name: 'Barrio Norte' });

    llenarPassword('actualClave1', 'nuevaClave1', 'nuevaClave1');
    fireEvent.click(screen.getByRole('button', { name: 'Cambiar contraseña' }));

    const dialogo = await screen.findByRole('dialog');
    expect(
      within(dialogo).getByText('¿Cambiar la contraseña?'),
    ).toBeDefined();
    expect(
      within(dialogo).getByText(
        'Al cambiar la contraseña, se cerrará la sesión en todos los dispositivos.',
      ),
    ).toBeDefined();
    expect(actualizarPerfil).not.toHaveBeenCalled();

    fireEvent.click(
      within(dialogo).getByRole('button', { name: 'Cambiar contraseña' }),
    );

    expect(
      await screen.findByRole('heading', { name: 'Ingresar' }),
    ).toBeDefined();
    expect(actualizarPerfil).toHaveBeenCalledWith({
      passwordActual: 'actualClave1',
      passwordNueva: 'nuevaClave1',
    });
    expect(cerrarSesionLocal).toHaveBeenCalledTimes(1);
    expect(router.state.location.pathname).toBe('/login');
  });

  it('muestra el error del servidor al cambiar la contraseña sin cerrar la sesión', async () => {
    instalarFetchBarrios();
    const actualizarPerfil = vi.fn(async () => {
      throw new ErrorApi('La contraseña actual no es correcta.', {
        estado: 400,
      });
    });
    const cerrarSesionLocal = vi.fn();
    montar({ valor: crearValorSesion({ actualizarPerfil, cerrarSesionLocal }) });
    await screen.findByRole('option', { name: 'Barrio Norte' });

    llenarPassword('incorrecta1', 'nuevaClave1', 'nuevaClave1');
    fireEvent.click(screen.getByRole('button', { name: 'Cambiar contraseña' }));
    const dialogo = await screen.findByRole('dialog');
    fireEvent.click(
      within(dialogo).getByRole('button', { name: 'Cambiar contraseña' }),
    );

    expect(
      await screen.findByText('La contraseña actual no es correcta.'),
    ).toBeDefined();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(cerrarSesionLocal).not.toHaveBeenCalled();
  });
});

describe('PerfilPagina con SesionProvider real (H-05)', () => {
  beforeEach(() => {
    limpiarTokens();
    localStorage.clear();
    consumirMotivoCierreSesion();
  });

  afterEach(() => {
    cleanup();
    limpiarTokens();
    localStorage.clear();
    vi.unstubAllGlobals();
    consumirMotivoCierreSesion();
  });

  it('al cambiar la contraseña cierra la sesión y /login muestra el aviso', async () => {
    const usuario = usuarioDePrueba('CIUDADANO');
    guardarTokens('access-vigente', 'refresh-vigente');
    const fetchSimulado = vi.fn(
      async (
        entrada: RequestInfo | URL,
        init?: RequestInit,
      ): Promise<Response> => {
        const url = String(entrada);
        const metodo = init?.method ?? 'GET';
        if (url.endsWith('/auth/me') && metodo === 'GET') {
          return respuestaJson(200, { usuario });
        }
        if (url.endsWith('/auth/me') && metodo === 'PATCH') {
          return respuestaJson(200, { usuario });
        }
        if (url.includes('/catalogo/barrios')) {
          return respuestaJson(200, { items: BARRIOS });
        }
        return respuestaJson(404, { error: 'Ruta no encontrada.' });
      },
    );
    vi.stubGlobal('fetch', fetchSimulado);

    const router = createMemoryRouter(
      [
        {
          path: '/perfil',
          element: (
            <RutaPrivada>
              <PerfilPagina />
            </RutaPrivada>
          ),
        },
        {
          path: '/login',
          element: (
            <RutaPublica>
              <LoginPagina />
            </RutaPublica>
          ),
        },
        { path: '/reportes', element: <h1>Mis reportes</h1> },
        { path: '/', element: <h1>Tablero</h1> },
      ],
      { initialEntries: ['/perfil'] },
    );

    render(
      <SesionProvider>
        <RouterProvider router={router} />
      </SesionProvider>,
    );

    expect(
      await screen.findByRole('heading', { name: 'Mi perfil' }),
    ).toBeDefined();
    await screen.findByRole('option', { name: 'Barrio Norte' });

    llenarPassword('actualClave1', 'nuevaClave1', 'nuevaClave1');
    fireEvent.click(screen.getByRole('button', { name: 'Cambiar contraseña' }));
    const dialogo = await screen.findByRole('dialog');
    fireEvent.click(
      within(dialogo).getByRole('button', { name: 'Cambiar contraseña' }),
    );

    expect(
      await screen.findByRole('heading', { name: 'Ingresar' }),
    ).toBeDefined();
    expect(
      await screen.findByText('Contraseña actualizada. Inicia sesión de nuevo.'),
    ).toBeDefined();
    expect(router.state.location.pathname).toBe('/login');
    expect(obtenerRefreshToken()).toBeNull();

    const llamadaPatch = fetchSimulado.mock.calls.find(
      (llamada) =>
        String(llamada[0]).endsWith('/auth/me') &&
        (llamada[1] as RequestInit | undefined)?.method === 'PATCH',
    );
    expect(llamadaPatch).toBeDefined();
    expect(
      JSON.parse(
        String((llamadaPatch?.[1] as RequestInit | undefined)?.body),
      ),
    ).toEqual({
      passwordActual: 'actualClave1',
      passwordNueva: 'nuevaClave1',
    });
  });
});
