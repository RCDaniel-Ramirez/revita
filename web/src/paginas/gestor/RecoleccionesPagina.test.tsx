import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { limpiarTokens } from '../../api/almacenTokens';
import type { Rol, UsuarioPublico } from '../../api/tipos';
import { SesionContexto, type ValorSesion } from '../../sesion/SesionContexto';
import { RecoleccionesPagina } from './RecoleccionesPagina';

const BARRIOS = [
  { id: 1, nombre: 'Centro', activo: true },
  { id: 2, nombre: 'La Esperanza', activo: true },
];
const MATERIALES = [
  { id: 10, nombre: 'Plástico', puntosPorKilo: 12, activo: true },
  { id: 11, nombre: 'Cartón', puntosPorKilo: 8, activo: true },
];

const PENDIENTE = {
  id: '11111111-1111-4111-8111-111111111111',
  ciudadanoId: '22222222-2222-4222-8222-222222222222',
  materialId: 10,
  materialNombre: 'Plástico',
  barrioId: 1,
  barrioNombre: 'Centro',
  descripcion: 'Bolsa con botellas',
  direccion: null,
  fotoUrl: '/uploads/foto.jpg',
  latitud: 4.65,
  longitud: -74.1,
  fechaCreacion: '2026-01-15T12:00:00.000Z',
};

const respuestaJson = (estado: number, cuerpo: unknown): Response =>
  ({
    ok: estado >= 200 && estado < 300,
    status: estado,
    text: async () => JSON.stringify(cuerpo),
  }) as unknown as Response;

function usuarioDePrueba(rol: Rol = 'GESTOR'): UsuarioPublico {
  return {
    id: '33333333-3333-4333-8333-333333333333',
    nombre: 'Gestor QA',
    correo: 'gestor.qa@revita.local',
    telefono: '3001234567',
    rol,
    barrioId: 1,
    saldoPuntos: 0,
    activo: true,
    fechaRegistro: '2026-01-01T00:00:00.000Z',
  };
}

function crearValorSesion(): ValorSesion {
  const usuario = usuarioDePrueba('GESTOR');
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

function montar() {
  const router = createMemoryRouter(
    [{ path: '/recolecciones', element: <RecoleccionesPagina /> }, { path: '/', element: <h1>Tablero</h1> }],
    { initialEntries: ['/recolecciones'] },
  );
  render(
    <SesionContexto.Provider value={crearValorSesion()}>
      <RouterProvider router={router} />
    </SesionContexto.Provider>,
  );
  return { router };
}

interface Consulta { barrioId: string | null; materialId: string | null; page: number; }
interface OpcionesFetch {
  pendientes?: (c: Consulta, llamada: number) => Response;
  alRegistrar?: (body: unknown) => Response | Promise<Response>;
}

function instalarFetch(opciones: OpcionesFetch = {}) {
  let llamadasPendientes = 0;
  const fetchSimulado = vi.fn(async (entrada: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = new URL(String(entrada));
    const metodo = init?.method ?? 'GET';
    if (url.pathname.endsWith('/catalogo/barrios')) return respuestaJson(200, { items: BARRIOS });
    if (url.pathname.endsWith('/catalogo/materiales')) return respuestaJson(200, { items: MATERIALES });
    if (url.pathname.endsWith('/recolecciones/pendientes') && metodo === 'GET') {
      llamadasPendientes += 1;
      const consulta: Consulta = {
        barrioId: url.searchParams.get('barrioId'),
        materialId: url.searchParams.get('materialId'),
        page: Number(url.searchParams.get('page') ?? '1'),
      };
      if (opciones.pendientes) return opciones.pendientes(consulta, llamadasPendientes);
      return respuestaJson(200, { items: [PENDIENTE], total: 1, page: 1, limit: 20 });
    }
    if (url.pathname.endsWith('/recolecciones') && metodo === 'POST') {
      const body = JSON.parse(String(init?.body ?? '{}')) as unknown;
      if (opciones.alRegistrar) return opciones.alRegistrar(body);
      return respuestaJson(201, { recoleccion: { id: 'r1', reporteId: PENDIENTE.id, gestorId: 'g1', pesoKg: 2.5, puntosGenerados: 30 } });
    }
    return respuestaJson(404, { error: 'Ruta no encontrada.' });
  });
  vi.stubGlobal('fetch', fetchSimulado);
  return fetchSimulado;
}

function llamadasPost(fetchSimulado: ReturnType<typeof vi.fn>) {
  return fetchSimulado.mock.calls.filter(
    (c) => String(c[0]).endsWith('/recolecciones') && (c[1] as RequestInit | undefined)?.method === 'POST',
  );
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

describe('RecoleccionesPagina (/recolecciones)', () => {
  it('muestra estado de carga y luego lista reportes pendientes', async () => {
    vi.stubGlobal('fetch', vi.fn((entrada: RequestInfo | URL) => {
      const url = String(entrada);
      if (url.includes('/catalogo/')) return Promise.resolve(respuestaJson(200, { items: [] }));
      return new Promise<Response>(() => {});
    }));
    montar();
    expect(screen.getByText('Cargando reportes pendientes…')).toBeDefined();
  });

  it('lista pendientes con foto, material, barrio, fecha, descripción y coordenadas', async () => {
    instalarFetch();
    montar();

    expect(await screen.findByRole('heading', { name: 'Plástico' })).toBeDefined();
    expect(screen.getAllByText('Centro').length).toBeGreaterThan(0);
    expect(screen.getByText('15/01/2026')).toBeDefined();
    expect(screen.getByText('Bolsa con botellas')).toBeDefined();
    expect(screen.getByAltText('Foto del reporte de Plástico')).toBeDefined();
    const linkMapa = screen.getByRole('link', { name: /Ver ubicación/ });
    expect(linkMapa.getAttribute('href')).toContain('google.com/maps');
    expect(screen.getByRole('button', { name: 'Registrar recolección' })).toBeDefined();
  });

  it('filtra por barrio y material', async () => {
    const consultas: Consulta[] = [];
    instalarFetch({
      pendientes: (c) => {
        consultas.push(c);
        return respuestaJson(200, { items: [PENDIENTE], total: 1, page: 1, limit: 20 });
      },
    });
    montar();
    await screen.findByRole('heading', { name: 'Plástico' });

    fireEvent.change(await screen.findByLabelText('Filtrar por barrio'), { target: { value: '2' } });
    expect(consultas.at(-1)?.barrioId).toBe('2');
    expect(consultas.at(-1)?.page).toBe(1);

    fireEvent.change(screen.getByLabelText('Filtrar por material'), { target: { value: '11' } });
    expect(consultas.at(-1)?.materialId).toBe('11');
  });

  it('muestra estado vacío cuando no hay pendientes', async () => {
    instalarFetch({ pendientes: () => respuestaJson(200, { items: [], total: 0, page: 1, limit: 20 }) });
    montar();
    expect(await screen.findByText('No hay reportes pendientes')).toBeDefined();
  });

  it('muestra error con reintento y recarga', async () => {
    const fetchSimulado = instalarFetch({
      pendientes: (_c, llamada) =>
        llamada === 1
          ? respuestaJson(500, { error: 'No se pudieron cargar los reportes pendientes.' })
          : respuestaJson(200, { items: [PENDIENTE], total: 1, page: 1, limit: 20 }),
    });
    montar();
    expect(await screen.findByText('No se pudieron cargar los reportes pendientes.')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByText('Bolsa con botellas')).toBeDefined();
    expect(fetchSimulado.mock.calls.filter(([u]) => String(u).includes('/recolecciones/pendientes')).length).toBe(2);
  });

  it('registra recolección exitosamente y muestra puntos acreditados', async () => {
    const fetchSimulado = instalarFetch({
      alRegistrar: (body) =>
        respuestaJson(201, {
          recoleccion: {
            id: 'r1',
            reporteId: (body as { reporteId: string }).reporteId,
            gestorId: 'g1',
            pesoKg: 2.5,
            puntosGenerados: 30,
          },
        }),
    });
    montar();
    expect(await screen.findByRole('heading', { name: 'Plástico' })).toBeDefined();

    fireEvent.click(screen.getByRole('button', { name: 'Registrar recolección' }));
    const dialogo = await screen.findByRole('dialog');
    expect(within(dialogo).getByText(/Registra el peso recolectado/)).toBeDefined();

    fireEvent.change(within(dialogo).getByLabelText('Peso (kg)'), { target: { value: '2.5' } });
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Registrar recolección' }));

    expect(await screen.findByText('Recolección registrada. Se acreditaron 30 puntos al ciudadano.')).toBeDefined();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(llamadasPost(fetchSimulado)).toHaveLength(1);
    expect(JSON.parse(String((llamadasPost(fetchSimulado)[0]?.[1] as RequestInit).body))).toEqual({
      reporteId: PENDIENTE.id,
      pesoKg: 2.5,
    });
  });

  it('muestra error 409 cuando el reporte ya fue recogido o cancelado', async () => {
    instalarFetch({
      alRegistrar: () => respuestaJson(409, { error: 'El reporte ya fue recogido o cancelado.' }),
    });
    montar();
    expect(await screen.findByRole('heading', { name: 'Plástico' })).toBeDefined();

    fireEvent.click(screen.getByRole('button', { name: 'Registrar recolección' }));
    const dialogo = await screen.findByRole('dialog');
    fireEvent.change(within(dialogo).getByLabelText('Peso (kg)'), { target: { value: '1' } });
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Registrar recolección' }));

    expect(await within(await screen.findByRole('dialog')).findByText('El reporte ya fue recogido o cancelado.')).toBeDefined();
    expect(screen.getByRole('dialog')).toBeDefined();
  });
});
