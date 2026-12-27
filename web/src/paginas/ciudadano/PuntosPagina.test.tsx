import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { limpiarTokens } from '../../api/almacenTokens';
import type { HistorialPuntos, Rol, UsuarioPublico } from '../../api/tipos';
import { SesionContexto, type ValorSesion } from '../../sesion/SesionContexto';
import { PuntosPagina } from './PuntosPagina';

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
    saldoPuntos: 150,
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

function montar() {
  const valor = crearValorSesion();
  const router = createMemoryRouter(
    [
      { path: '/puntos', element: <PuntosPagina /> },
      { path: '/recompensas', element: <h1>Recompensas</h1> },
      { path: '/reportes/nuevo', element: <h1>Nuevo reporte</h1> },
      { path: '/', element: <h1>Tablero</h1> },
    ],
    { initialEntries: ['/puntos'] },
  );
  render(
    <SesionContexto.Provider value={valor}>
      <RouterProvider router={router} />
    </SesionContexto.Provider>,
  );
  return { router };
}

interface ConsultaPuntos {
  tipo: string | null;
  page: number;
  limit: number;
}

interface OpcionesFetch {
  historial?: (consulta: ConsultaPuntos, llamada: number) => Response;
}

function instalarFetch(opciones: OpcionesFetch = {}) {
  let llamadas = 0;
  const fetchSimulado = vi.fn(async (entrada: RequestInfo | URL): Promise<Response> => {
    const url = new URL(String(entrada));
    if (url.pathname.endsWith('/puntos')) {
      llamadas += 1;
      const consulta: ConsultaPuntos = {
        tipo: url.searchParams.get('tipo'),
        page: Number(url.searchParams.get('page') ?? '1'),
        limit: Number(url.searchParams.get('limit') ?? '20'),
      };
      if (opciones.historial) return opciones.historial(consulta, llamadas);
      const cuerpo: HistorialPuntos = {
        saldoPuntos: 150,
        items: [],
        total: 0,
        page: 1,
        limit: 20,
      };
      return respuestaJson(200, cuerpo);
    }
    return respuestaJson(404, { error: 'Ruta no encontrada.' });
  });
  vi.stubGlobal('fetch', fetchSimulado);
  return fetchSimulado;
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

describe('PuntosPagina (/puntos)', () => {
  it('muestra estado de carga mientras llega el historial', () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>(() => {})));
    montar();

    expect(screen.getByText('Cargando saldo…')).toBeDefined();
    expect(screen.getByText('Cargando movimientos…')).toBeDefined();
  });

  it('muestra saldo y movimientos con signo y contexto', async () => {
    instalarFetch({
      historial: () =>
        respuestaJson(200, {
          saldoPuntos: 150,
          total: 2,
          page: 1,
          limit: 20,
          items: [
            {
              id: 'm1',
              tipo: 'GANADO',
              puntos: 45,
              fecha: '2026-01-15T12:00:00.000Z',
              recoleccionId: 'r1',
              recompensaId: null,
              materialNombre: 'Plástico',
              pesoKg: 12.4,
              recompensaNombre: null,
            },
            {
              id: 'm2',
              tipo: 'CANJEADO',
              puntos: 200,
              fecha: '2026-01-16T12:00:00.000Z',
              recoleccionId: null,
              recompensaId: 5,
              materialNombre: null,
              pesoKg: null,
              recompensaNombre: 'Descuento tienda',
            },
          ],
        } satisfies HistorialPuntos),
    });
    montar();

    expect(await screen.findByText('150')).toBeDefined();
    expect(screen.getByText('Plástico — 12,4 kg')).toBeDefined();
    expect(screen.getByText('Descuento tienda')).toBeDefined();
    expect(screen.getByText('+45')).toBeDefined();
    expect(screen.getByText('−200')).toBeDefined();
    expect(screen.getAllByText('15/01/2026').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('16/01/2026').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('2 movimientos')).toBeDefined();
  });

  it('muestra estado vacío con enlaces a crear reporte y recompensas', async () => {
    instalarFetch({
      historial: () =>
        respuestaJson(200, {
          saldoPuntos: 0,
          items: [],
          total: 0,
          page: 1,
          limit: 20,
        }),
    });
    montar();

    expect(await screen.findByText('Aún no tienes movimientos')).toBeDefined();
    expect(
      screen.getByText('Cuando recojas o canjes puntos, verás el historial aquí.'),
    ).toBeDefined();
    expect(screen.getByRole('link', { name: 'Crear reporte' }).getAttribute('href')).toBe(
      '/reportes/nuevo',
    );
    expect(screen.getByRole('link', { name: 'Ver recompensas' }).getAttribute('href')).toBe(
      '/recompensas',
    );
  });

  it('muestra error con reintento y recarga el historial', async () => {
    const fetchSimulado = instalarFetch({
      historial: (_consulta, llamada) =>
        llamada === 1
          ? respuestaJson(500, { error: 'No se pudo cargar el historial de puntos.' })
          : respuestaJson(200, {
              saldoPuntos: 20,
              total: 1,
              page: 1,
              limit: 20,
              items: [
                {
                  id: 'm1',
                  tipo: 'GANADO',
                  puntos: 20,
                  fecha: '2026-01-15T12:00:00.000Z',
                  recoleccionId: 'r1',
                  recompensaId: null,
                  materialNombre: 'Vidrio',
                  pesoKg: 10,
                  recompensaNombre: null,
                },
              ],
            }),
    });
    montar();

    expect(
      await screen.findByText('No se pudo cargar el historial de puntos.'),
    ).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(await screen.findByText('Vidrio — 10,0 kg')).toBeDefined();
    expect(
      fetchSimulado.mock.calls.filter(([url]) => String(url).includes('/puntos')).length,
    ).toBe(2);
  });

  it('filtra por GANADO y por CANJEADO y vuelve a página 1', async () => {
    const consultas: ConsultaPuntos[] = [];
    instalarFetch({
      historial: (consulta) => {
        consultas.push(consulta);
        if (consulta.tipo === 'GANADO') {
          return respuestaJson(200, {
            saldoPuntos: 150,
            total: 1,
            page: 1,
            limit: 20,
            items: [
              {
                id: 'm1',
                tipo: 'GANADO',
                puntos: 45,
                fecha: '2026-01-15T12:00:00.000Z',
                recoleccionId: 'r1',
                recompensaId: null,
                materialNombre: 'Plástico',
                pesoKg: 12.4,
                recompensaNombre: null,
              },
            ],
          });
        }
        if (consulta.tipo === 'CANJEADO') {
          return respuestaJson(200, {
            saldoPuntos: 150,
            total: 0,
            page: 1,
            limit: 20,
            items: [],
          });
        }
        return respuestaJson(200, {
          saldoPuntos: 150,
          total: 1,
          page: 1,
          limit: 20,
          items: [
            {
              id: 'm2',
              tipo: 'CANJEADO',
              puntos: 200,
              fecha: '2026-01-16T12:00:00.000Z',
              recoleccionId: null,
              recompensaId: 5,
              materialNombre: null,
              pesoKg: null,
              recompensaNombre: 'Descuento tienda',
            },
          ],
        });
      },
    });
    montar();

    expect(await screen.findByText('Descuento tienda')).toBeDefined();

    fireEvent.change(screen.getByLabelText('Filtrar por tipo'), {
      target: { value: 'GANADO' },
    });
    expect(await screen.findByText('Plástico — 12,4 kg')).toBeDefined();
    expect(consultas.at(-1)?.tipo).toBe('GANADO');
    expect(consultas.at(-1)?.page).toBe(1);

    fireEvent.change(screen.getByLabelText('Filtrar por tipo'), {
      target: { value: 'CANJEADO' },
    });
    expect(await screen.findByText('No hay movimientos con este filtro')).toBeDefined();
    expect(consultas.at(-1)?.tipo).toBe('CANJEADO');
    expect(consultas.at(-1)?.page).toBe(1);
  });
});
