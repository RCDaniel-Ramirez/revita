import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { limpiarTokens } from '../../api/almacenTokens';
import type {
  BarrioPublico,
  MaterialPublico,
  ReportePublico,
  Rol,
  UsuarioPublico,
} from '../../api/tipos';
import {
  SesionContexto,
  type ValorSesion,
} from '../../sesion/SesionContexto';
import { MisReportesPagina } from './MisReportesPagina';

const MATERIALES: MaterialPublico[] = [
  { id: 10, nombre: 'Plástico', puntosPorKilo: 3, activo: true },
  { id: 11, nombre: 'Vidrio', puntosPorKilo: 2, activo: true },
];

const BARRIOS: BarrioPublico[] = [
  { id: 1, nombre: 'Barrio Norte', activo: true },
  { id: 2, nombre: 'Barrio Sur', activo: true },
];

function reporteDePrueba(
  cambios: Partial<ReportePublico> = {},
): ReportePublico {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    ciudadanoId: '22222222-2222-4222-8222-222222222222',
    materialId: 10,
    barrioId: 1,
    descripcion: 'Bolsa llena',
    direccion: null,
    fotoUrl: '/uploads/foto.jpg',
    latitud: null,
    longitud: null,
    estado: 'PENDIENTE',
    fechaCreacion: '2026-01-15T12:00:00.000Z',
    ...cambios,
  };
}

const respuestaJson = (estado: number, cuerpo: unknown): Response =>
  ({
    ok: estado >= 200 && estado < 300,
    status: estado,
    text: async () => JSON.stringify(cuerpo),
  }) as unknown as Response;

function usuarioDePrueba(rol: Rol = 'CIUDADANO'): UsuarioPublico {
  return {
    id: '22222222-2222-4222-8222-222222222222',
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

function crearValorSesion(): ValorSesion {
  const usuario = usuarioDePrueba();
  return {
    usuario,
    cargando: false,
    iniciarSesion: vi.fn(async () => usuario),
    registrarCuenta: vi.fn(async () => usuario),
    cerrarSesion: vi.fn(async () => {}),
    cerrarSesionLocal: vi.fn(),
    actualizarPerfil: vi.fn(async () => usuario),
  };
}

type EntradaInicial = string | { pathname: string; state?: unknown };

function montar(entrada: EntradaInicial = '/reportes') {
  const valor = crearValorSesion();
  const router = createMemoryRouter(
    [
      { path: '/reportes', element: <MisReportesPagina /> },
      { path: '/reportes/nuevo', element: <h1>Nuevo reporte</h1> },
      { path: '/', element: <h1>Tablero</h1> },
    ],
    { initialEntries: [entrada] },
  );

  render(
    <SesionContexto.Provider value={valor}>
      <RouterProvider router={router} />
    </SesionContexto.Provider>,
  );

  return { router, valor };
}

interface ConsultaReportes {
  estado: string | null;
  page: number;
  limit: number;
}

interface OpcionesFetchReportes {
  materiales?: MaterialPublico[];
  barrios?: BarrioPublico[];
  reportes?: (consulta: ConsultaReportes, llamada: number) => Response;
  alCancelar?: (id: string) => Response | Promise<Response>;
}

function instalarFetch(opciones: OpcionesFetchReportes = {}) {
  let llamadasReportes = 0;
  const fetchSimulado = vi.fn(
    async (
      entrada: RequestInfo | URL,
      init?: RequestInit,
    ): Promise<Response> => {
      const url = new URL(String(entrada));
      const metodo = init?.method ?? 'GET';

      if (url.pathname.endsWith('/catalogo/materiales')) {
        return respuestaJson(200, {
          items: opciones.materiales ?? MATERIALES,
        });
      }
      if (url.pathname.endsWith('/catalogo/barrios')) {
        return respuestaJson(200, { items: opciones.barrios ?? BARRIOS });
      }
      if (url.pathname.endsWith('/reportes/mios') && metodo === 'GET') {
        llamadasReportes += 1;
        const consulta: ConsultaReportes = {
          estado: url.searchParams.get('estado'),
          page: Number(url.searchParams.get('page') ?? '1'),
          limit: Number(url.searchParams.get('limit') ?? '20'),
        };
        if (opciones.reportes) {
          return opciones.reportes(consulta, llamadasReportes);
        }
        return respuestaJson(200, {
          items: [reporteDePrueba()],
          total: 1,
          page: 1,
          limit: 20,
        });
      }

      const cancelacion = /\/reportes\/([^/]+)\/cancelar$/.exec(
        url.pathname,
      );
      if (cancelacion && metodo === 'PATCH') {
        const id = decodeURIComponent(cancelacion[1] ?? '');
        if (opciones.alCancelar) return opciones.alCancelar(id);
        return respuestaJson(200, {
          reporte: reporteDePrueba({ id, estado: 'CANCELADO' }),
        });
      }

      return respuestaJson(404, { error: 'Ruta no encontrada.' });
    },
  );
  vi.stubGlobal('fetch', fetchSimulado);
  return fetchSimulado;
}

function llamadasParche(
  fetchSimulado: ReturnType<typeof vi.fn>,
): Array<[RequestInfo | URL, RequestInit | undefined]> {
  return fetchSimulado.mock.calls.filter(
    (llamada) =>
      String(llamada[0]).includes('/cancelar') &&
      (llamada[1] as RequestInit | undefined)?.method === 'PATCH',
  ) as Array<[RequestInfo | URL, RequestInit | undefined]>;
}

beforeEach(() => {
  limpiarTokens();
  localStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  limpiarTokens();
  localStorage.clear();
});

describe('MisReportesPagina (/reportes)', () => {
  it('muestra el estado de carga con 4 skeletons mientras llega la lista', () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise<Response>(() => {})),
    );
    montar();

    expect(screen.getByText('Cargando reportes…')).toBeDefined();
    expect(screen.getByRole('status')).toBeDefined();
  });

  it('listan los reportes con material, barrio, estado, fecha y descripción del catálogo', async () => {
    instalarFetch({
      reportes: () =>
        respuestaJson(200, {
          items: [
            reporteDePrueba({
              id: '11111111-1111-4111-8111-111111111111',
              estado: 'PENDIENTE',
              descripcion: 'Bolsa llena',
              materialId: 10,
              barrioId: 1,
            }),
            reporteDePrueba({
              id: '33333333-3333-4333-8333-333333333333',
              estado: 'RECOGIDO',
              descripcion: null,
              materialId: 11,
              barrioId: 2,
            }),
          ],
          total: 2,
          page: 1,
          limit: 20,
        }),
    });
    montar();

    expect(await screen.findByText('Plástico')).toBeDefined();
    expect(screen.getByText('Barrio Norte')).toBeDefined();
    expect(screen.getByText('Vidrio')).toBeDefined();
    expect(screen.getByText('Barrio Sur')).toBeDefined();
    // "PENDIENTE" también aparece como opción del filtro; la etiqueta es un <span>.
    expect(
      screen.getAllByText('PENDIENTE').some((el) => el.tagName === 'SPAN'),
    ).toBe(true);
    expect(
      screen.getAllByText('RECOGIDO').some((el) => el.tagName === 'SPAN'),
    ).toBe(true);
    expect(screen.getByText('Bolsa llena')).toBeDefined();
    expect(screen.getByText('Sin descripción.')).toBeDefined();
    expect(screen.getAllByText('15/01/2026')).toHaveLength(2);
    expect(screen.getByText('2 reportes')).toBeDefined();

    const foto = screen.getByAltText('Foto del reporte de Plástico');
    expect(foto.getAttribute('src')).toBe(
      'http://localhost:3000/uploads/foto.jpg',
    );
    // Solo el reporte PENDIENTE muestra la acción de cancelar.
    expect(
      screen.getAllByRole('button', { name: 'Cancelar reporte' }),
    ).toHaveLength(1);
  });

  it('usa los respaldos "Material #ID" y "Barrio #ID" si el catálogo no los trae', async () => {
    instalarFetch({
      materiales: [],
      barrios: [],
      reportes: () =>
        respuestaJson(200, {
          items: [
            reporteDePrueba({
              materialId: 99,
              barrioId: 88,
            }),
          ],
          total: 1,
          page: 1,
          limit: 20,
        }),
    });
    montar();

    expect(await screen.findByText('Material #99')).toBeDefined();
    expect(screen.getByText('Barrio #88')).toBeDefined();
    expect(
      screen.getByAltText('Foto del reporte de Material #99'),
    ).toBeDefined();
  });

  it('muestra el estado vacío con ilustración y enlace a /reportes/nuevo', async () => {
    instalarFetch({
      reportes: () =>
        respuestaJson(200, { items: [], total: 0, page: 1, limit: 20 }),
    });
    const { router } = montar();

    expect(await screen.findByText('Aún no tienes reportes')).toBeDefined();
    expect(
      screen.getByText('Publica tu primer reporte y suma puntos por cada kilo.'),
    ).toBeDefined();
    expect(
      screen.getByAltText('Tomando una foto de residuos con el celular'),
    ).toBeDefined();

    const enlace = screen.getByRole('link', { name: 'Crear reporte' });
    expect(enlace.getAttribute('href')).toBe('/reportes/nuevo');
    fireEvent.click(enlace);

    expect(
      await screen.findByRole('heading', { name: 'Nuevo reporte' }),
    ).toBeDefined();
    expect(router.state.location.pathname).toBe('/reportes/nuevo');
  });

  it('muestra el error de la lista con Reintentar y recarga al reintentar', async () => {
    const fetchSimulado = instalarFetch({
      reportes: (_consulta, llamada) =>
        llamada === 1
          ? respuestaJson(500, {
              error: 'No se pudieron cargar los reportes.',
            })
          : respuestaJson(200, {
              items: [reporteDePrueba({ descripcion: 'Reporte recuperado' })],
              total: 1,
              page: 1,
              limit: 20,
            }),
    });
    montar();

    expect(
      await screen.findByText('No se pudieron cargar los reportes.'),
    ).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(await screen.findByText('Reporte recuperado')).toBeDefined();
    expect(
      fetchSimulado.mock.calls.filter(([url]) =>
        String(url).includes('/reportes/mios'),
      ),
    ).toHaveLength(2);
  });

  it('filtra por estado, vuelve a la página 1 y muestra el vacío filtrado', async () => {
    const consultas: ConsultaReportes[] = [];
    instalarFetch({
      reportes: (consulta) => {
        consultas.push(consulta);
        if (consulta.estado === 'CANCELADO') {
          return respuestaJson(200, {
            items: [
              reporteDePrueba({
                id: '44444444-4444-4444-8444-444444444444',
                estado: 'CANCELADO',
                materialId: 11,
                barrioId: 2,
                descripcion: 'Cancelado a mano',
              }),
            ],
            total: 1,
            page: 1,
            limit: 20,
          });
        }
        if (consulta.estado === 'RECOGIDO') {
          return respuestaJson(200, {
            items: [],
            total: 0,
            page: 1,
            limit: 20,
          });
        }
        return respuestaJson(200, {
          items: [reporteDePrueba({ descripcion: 'Pendiente original' })],
          total: 1,
          page: 1,
          limit: 20,
        });
      },
    });
    montar();

    expect(await screen.findByText('Pendiente original')).toBeDefined();

    const filtro = screen.getByLabelText('Filtrar por estado');
    fireEvent.change(filtro, { target: { value: 'CANCELADO' } });

    expect(await screen.findByText('Cancelado a mano')).toBeDefined();
    expect(consultas.at(-1)?.estado).toBe('CANCELADO');
    expect(consultas.at(-1)?.page).toBe(1);
    expect(screen.queryByText('Pendiente original')).toBeNull();

    fireEvent.change(filtro, { target: { value: 'RECOGIDO' } });
    expect(
      await screen.findByText('No hay reportes con este estado'),
    ).toBeDefined();
    expect(screen.getByRole('link', { name: 'Crear reporte' })).toBeDefined();
  });

  it('pagina de 20 en 20 y solicita la siguiente página', async () => {
    const paginas: number[] = [];
    instalarFetch({
      reportes: (consulta) => {
        paginas.push(consulta.page);
        if (consulta.page === 2) {
          return respuestaJson(200, {
            items: [
              reporteDePrueba({
                id: '55555555-5555-4555-8555-555555555555',
                descripcion: 'Reporte página 2',
              }),
            ],
            total: 21,
            page: 2,
            limit: 20,
          });
        }
        return respuestaJson(200, {
          items: [reporteDePrueba({ descripcion: 'Reporte página 1' })],
          total: 21,
          page: 1,
          limit: 20,
        });
      },
    });
    montar();

    expect(await screen.findByText('Reporte página 1')).toBeDefined();
    expect(screen.getByText('Página 1 de 2')).toBeDefined();

    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));

    expect(await screen.findByText('Reporte página 2')).toBeDefined();
    expect(await screen.findByText('Página 2 de 2')).toBeDefined();
    expect(paginas).toEqual([1, 2]);
  });

  it('cancela un reporte PENDIENTE tras confirmar y refresca la lista', async () => {
    let cancelado = false;
    const fetchSimulado = instalarFetch({
      reportes: () =>
        respuestaJson(200, {
          items: [
            reporteDePrueba({
              estado: cancelado ? 'CANCELADO' : 'PENDIENTE',
            }),
          ],
          total: 1,
          page: 1,
          limit: 20,
        }),
      alCancelar: (id) => {
        cancelado = true;
        return respuestaJson(200, {
          reporte: reporteDePrueba({ id, estado: 'CANCELADO' }),
        });
      },
    });
    montar();

    expect(await screen.findByText('PENDIENTE')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar reporte' }));

    const dialogo = await screen.findByRole('dialog');
    expect(within(dialogo).getByText('¿Cancelar este reporte?')).toBeDefined();
    expect(
      within(dialogo).getByText('Esta acción no se puede deshacer.'),
    ).toBeDefined();
    expect(llamadasParche(fetchSimulado)).toHaveLength(0);

    fireEvent.click(
      within(dialogo).getByRole('button', { name: 'Cancelar reporte' }),
    );

    expect(await screen.findByText('CANCELADO')).toBeDefined();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Cancelar reporte' })).toBeNull();

    const parches = llamadasParche(fetchSimulado);
    expect(parches).toHaveLength(1);
    expect(String(parches[0]?.[0])).toContain(
      '/reportes/11111111-1111-4111-8111-111111111111/cancelar',
    );
    expect(
      fetchSimulado.mock.calls.filter(([url, init]) => {
        const metodo = (init as RequestInit | undefined)?.method ?? 'GET';
        return String(url).includes('/reportes/mios') && metodo === 'GET';
      }).length,
    ).toBeGreaterThanOrEqual(2);
  });

  it.each([
    'El reporte ya fue atendido por un gestor.',
    'Solo se pueden cancelar reportes pendientes.',
  ] as const)(
    'muestra el mensaje 409 "%s" al cancelar sin cerrar el flujo',
    async (mensaje) => {
      instalarFetch({
        alCancelar: () => respuestaJson(409, { error: mensaje }),
      });
      montar();

      expect(await screen.findByText('PENDIENTE')).toBeDefined();
      fireEvent.click(
        screen.getByRole('button', { name: 'Cancelar reporte' }),
      );
      const dialogo = await screen.findByRole('dialog');
      fireEvent.click(
        within(dialogo).getByRole('button', { name: 'Cancelar reporte' }),
      );

      expect(await screen.findByText(mensaje)).toBeDefined();
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(
        screen.getAllByText('PENDIENTE').some((el) => el.tagName === 'SPAN'),
      ).toBe(true);
    },
  );

  it('muestra el aviso de éxito que llega desde /reportes/nuevo', async () => {
    instalarFetch();
    montar({
      pathname: '/reportes',
      state: { aviso: 'Reporte enviado.' },
    });

    expect(await screen.findByText('Reporte enviado.')).toBeDefined();
    expect(await screen.findByText('Plástico')).toBeDefined();
  });
});
