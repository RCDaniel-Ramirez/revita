import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ErrorApi, MENSAJE_RATE_LIMIT } from '../../api/clienteHttp';
import type { BarrioPublico, Rol, UsuarioPublico } from '../../api/tipos';
import { SesionContexto, type ValorSesion } from '../../sesion/SesionContexto';
import { RegistroPagina } from './RegistroPagina';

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

function usuarioDePrueba(rol: Rol = 'CIUDADANO'): UsuarioPublico {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    nombre: 'Ana Recicla',
    correo: 'ana@ejemplo.com',
    telefono: '3001234567',
    rol,
    barrioId: 1,
    saldoPuntos: 0,
    activo: true,
    fechaRegistro: '2026-01-01T00:00:00.000Z',
  };
}

function crearValorSesion(cambios: Partial<ValorSesion> = {}): ValorSesion {
  return {
    usuario: null,
    cargando: false,
    iniciarSesion: vi.fn(async () => usuarioDePrueba('CIUDADANO')),
    registrarCuenta: vi.fn(async () => usuarioDePrueba('CIUDADANO')),
    cerrarSesion: vi.fn(async () => {}),
    cerrarSesionLocal: vi.fn(),
    actualizarPerfil: vi.fn(async () => usuarioDePrueba('CIUDADANO')),
    ...cambios,
  };
}

type EntradaInicial = string | { pathname: string; state?: unknown };

function montar(
  opciones: { valor?: ValorSesion; entrada?: EntradaInicial } = {},
) {
  const valor = opciones.valor ?? crearValorSesion();
  const router = createMemoryRouter(
    [
      { path: '/registro', element: <RegistroPagina /> },
      { path: '/login', element: <h1>Ingresar</h1> },
      { path: '/reportes', element: <h1>Mis reportes</h1> },
      { path: '/puntos', element: <h1>Mis puntos</h1> },
      { path: '/', element: <h1>Tablero</h1> },
    ],
    { initialEntries: [opciones.entrada ?? '/registro'] },
  );

  render(
    <SesionContexto.Provider value={valor}>
      <RouterProvider router={router} />
    </SesionContexto.Provider>,
  );

  return { router, valor };
}

/** Simula `GET /catalogo/barrios` con respuestas por número de llamada. */
function instalarFetchBarrios(
  responder?: (llamada: number) => Response,
): ReturnType<typeof vi.fn> {
  let llamadas = 0;
  const fetchSimulado = vi.fn(
    async (entrada: RequestInfo | URL): Promise<Response> => {
      const url = String(entrada);
      if (url.includes('/catalogo/barrios')) {
        llamadas += 1;
        if (responder) return responder(llamadas);
        return respuestaJson(200, { items: BARRIOS });
      }
      return respuestaJson(404, { error: 'Ruta no encontrada.' });
    },
  );
  vi.stubGlobal('fetch', fetchSimulado);
  return fetchSimulado;
}

function llenarFormulario(opciones: { confirmar?: string } = {}): void {
  fireEvent.change(screen.getByLabelText('Nombre'), {
    target: { value: 'Ana Recicla' },
  });
  fireEvent.change(screen.getByLabelText('Correo'), {
    target: { value: 'Ana@Ejemplo.com' },
  });
  fireEvent.change(screen.getByLabelText('Teléfono'), {
    target: { value: '3001234567' },
  });
  fireEvent.change(screen.getByLabelText('Contraseña'), {
    target: { value: 'clave1234' },
  });
  fireEvent.change(screen.getByLabelText('Confirmar contraseña'), {
    target: { value: opciones.confirmar ?? 'clave1234' },
  });
  fireEvent.change(screen.getByLabelText('Barrio'), {
    target: { value: '1' },
  });
  fireEvent.click(
    screen.getByRole('checkbox', {
      name: /Acepto el tratamiento de datos personales/,
    }),
  );
}

function enviar(): void {
  fireEvent.click(screen.getByRole('button', { name: 'Registrarse' }));
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('RegistroPagina (/registro)', () => {
  it('muestra "Cargando barrios…" mientras llega el catálogo', () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise<Response>(() => {})),
    );
    montar();

    expect(screen.getByText('Cargando barrios…')).toBeDefined();
    expect(
      screen.getByRole('heading', { name: 'Ingresar dirección' }),
    ).toBeDefined();
  });

  it('carga los barrios activos en el selector', async () => {
    const fetchSimulado = instalarFetchBarrios();
    montar();

    expect(
      await screen.findByRole('option', { name: 'Barrio Norte' }),
    ).toBeDefined();
    expect(screen.getByRole('option', { name: 'Barrio Sur' })).toBeDefined();
    expect(String(fetchSimulado.mock.calls[0]?.[0])).toContain(
      '/catalogo/barrios',
    );
  });

  it('muestra el estado vacío de barrios y permite reintentar', async () => {
    const fetchSimulado = instalarFetchBarrios((llamada) =>
      llamada === 1
        ? respuestaJson(200, { items: [] })
        : respuestaJson(200, { items: BARRIOS }),
    );
    montar();

    expect(
      await screen.findByText('No hay barrios disponibles.'),
    ).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(
      await screen.findByRole('option', { name: 'Barrio Norte' }),
    ).toBeDefined();
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
  });

  it('muestra el error del backend al cargar barrios y permite reintentar', async () => {
    const fetchSimulado = instalarFetchBarrios((llamada) =>
      llamada === 1
        ? respuestaJson(500, { error: 'No se pudieron cargar los barrios.' })
        : respuestaJson(200, { items: BARRIOS }),
    );
    montar();

    expect(
      await screen.findByText('No se pudieron cargar los barrios.'),
    ).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(
      await screen.findByRole('option', { name: 'Barrio Norte' }),
    ).toBeDefined();
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
  });

  it('valida los campos con los mensajes Zod y exige barrio y aceptación de datos', async () => {
    instalarFetchBarrios();
    const registrarCuenta = vi.fn(async () => usuarioDePrueba('CIUDADANO'));
    montar({ valor: crearValorSesion({ registrarCuenta }) });
    await screen.findByLabelText('Barrio');

    enviar();

    expect(
      screen.getByText('El nombre debe tener al menos 2 caracteres.'),
    ).toBeDefined();
    expect(screen.getByText('El correo es obligatorio.')).toBeDefined();
    expect(
      screen.getByText('El teléfono no tiene un formato válido.'),
    ).toBeDefined();
    expect(
      screen.getByText('La contraseña debe tener al menos 8 caracteres.'),
    ).toBeDefined();
    expect(screen.getByText('Debe seleccionar un barrio.')).toBeDefined();
    expect(
      screen.getByText(
        'Debe aceptar el tratamiento de datos personales para registrarse.',
      ),
    ).toBeDefined();
    expect(registrarCuenta).not.toHaveBeenCalled();
  });

  it('marca error local cuando la confirmación de la contraseña no coincide', async () => {
    instalarFetchBarrios();
    const registrarCuenta = vi.fn(async () => usuarioDePrueba('CIUDADANO'));
    montar({ valor: crearValorSesion({ registrarCuenta }) });
    await screen.findByLabelText('Barrio');

    llenarFormulario({ confirmar: 'otraClave1' });
    enviar();

    expect(
      screen.getByText('La confirmación de la contraseña no coincide.'),
    ).toBeDefined();
    expect(registrarCuenta).not.toHaveBeenCalled();
  });

  it.each([
    [
      409,
      'El correo ya existe en el sistema.',
      'El correo ya está registrado.',
    ],
    [
      400,
      'El barrio seleccionado no existe o está inactivo.',
      'El barrio seleccionado no existe o está inactivo.',
    ],
    [429, 'Texto plano del limitador.', MENSAJE_RATE_LIMIT],
  ] as const)(
    'traduce el error %i del servidor al mensaje esperado',
    async (estado, mensajeBackend, mensajeEsperado) => {
      instalarFetchBarrios();
      const registrarCuenta = vi.fn(async () => {
        throw new ErrorApi(mensajeBackend, { estado });
      });
      montar({ valor: crearValorSesion({ registrarCuenta }) });
      await screen.findByLabelText('Barrio');

      llenarFormulario();
      enviar();

      expect(await screen.findByText(mensajeEsperado)).toBeDefined();
    },
  );

  it('permite escribir el barrio manualmente y lo envía en direccion con ciudad y calle', async () => {
    instalarFetchBarrios();
    const registrarCuenta = vi.fn(async () => usuarioDePrueba('CIUDADANO'));
    const { router } = montar({ valor: crearValorSesion({ registrarCuenta }) });
    await screen.findByLabelText('Barrio');

    llenarFormulario();
    fireEvent.click(
      screen.getByRole('checkbox', { name: 'Mi barrio no está en la lista' }),
    );
    fireEvent.change(screen.getByLabelText('Nombre de tu barrio'), {
      target: { value: '  Barrio La Colina  ' },
    });
    fireEvent.change(screen.getByLabelText('Ciudad'), {
      target: { value: '  Bogotá  ' },
    });
    fireEvent.change(screen.getByLabelText('Dirección (calle y número)'), {
      target: { value: '  Calle 10 #5-20  ' },
    });
    enviar();

    expect(
      await screen.findByRole('heading', { name: 'Mis reportes' }),
    ).toBeDefined();
    expect(router.state.location.pathname).toBe('/reportes');
    expect(registrarCuenta).toHaveBeenCalledWith(
      expect.objectContaining({
        barrioId: 1,
        ciudad: 'Bogotá',
        direccion: 'Barrio La Colina, Calle 10 #5-20',
      }),
    );
  });

  it('exige el nombre del barrio cuando se marca "Mi barrio no está en la lista"', async () => {
    instalarFetchBarrios();
    const registrarCuenta = vi.fn(async () => usuarioDePrueba('CIUDADANO'));
    montar({ valor: crearValorSesion({ registrarCuenta }) });
    await screen.findByLabelText('Barrio');

    llenarFormulario();
    fireEvent.click(
      screen.getByRole('checkbox', { name: 'Mi barrio no está en la lista' }),
    );
    enviar();

    expect(screen.getByText('Escribe el nombre de tu barrio.')).toBeDefined();
    expect(registrarCuenta).not.toHaveBeenCalled();
  });

  it('registra la cuenta, inicia sesión automáticamente y entra a /reportes', async () => {
    instalarFetchBarrios();
    const registrarCuenta = vi.fn(async () => usuarioDePrueba('CIUDADANO'));
    const { router } = montar({ valor: crearValorSesion({ registrarCuenta }) });
    await screen.findByLabelText('Barrio');

    llenarFormulario();
    enviar();

    expect(
      await screen.findByRole('heading', { name: 'Mis reportes' }),
    ).toBeDefined();
    expect(router.state.location.pathname).toBe('/reportes');
    expect(registrarCuenta).toHaveBeenCalledWith({
      nombre: 'Ana Recicla',
      correo: 'ana@ejemplo.com',
      telefono: '3001234567',
      password: 'clave1234',
      barrioId: 1,
      aceptaDatos: true,
    });
  });

  it('respeta el destino pendiente tras registrarse', async () => {
    instalarFetchBarrios();
    const registrarCuenta = vi.fn(async () => usuarioDePrueba('CIUDADANO'));
    const { router } = montar({
      valor: crearValorSesion({ registrarCuenta }),
      entrada: { pathname: '/registro', state: { desde: '/puntos' } },
    });
    await screen.findByLabelText('Barrio');

    llenarFormulario();
    enviar();

    expect(
      await screen.findByRole('heading', { name: 'Mis puntos' }),
    ).toBeDefined();
    expect(router.state.location.pathname).toBe('/puntos');
  });
});
