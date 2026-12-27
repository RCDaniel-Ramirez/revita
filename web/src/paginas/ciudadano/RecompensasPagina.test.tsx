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
  ListadoRecompensas,
  RecompensaPublica,
  Rol,
  UsuarioPublico,
} from '../../api/tipos';
import { SesionContexto, type ValorSesion } from '../../sesion/SesionContexto';
import { RecompensasPagina } from './RecompensasPagina';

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

function recompensa(id: number, nombre: string, costoPuntos: number): RecompensaPublica {
  return { id, nombre, descripcion: `Descripción de ${nombre}`, costoPuntos, activo: true };
}

function montar() {
  const valor = crearValorSesion();
  const router = createMemoryRouter(
    [
      { path: '/recompensas', element: <RecompensasPagina /> },
      { path: '/puntos', element: <h1>Mis puntos</h1> },
      { path: '/', element: <h1>Tablero</h1> },
    ],
    { initialEntries: ['/recompensas'] },
  );
  render(
    <SesionContexto.Provider value={valor}>
      <RouterProvider router={router} />
    </SesionContexto.Provider>,
  );
  return { router };
}

interface OpcionesFetch {
  saldo?: number;
  recompensas?: ListadoRecompensas;
  alCanjear?: (cuerpo: unknown) => Response | Promise<Response>;
  recompensasRespuesta?: (llamada: number) => Response;
}

function instalarFetch(opciones: OpcionesFetch = {}) {
  let llamadasRecompensas = 0;
  const fetchSimulado = vi.fn(
    async (entrada: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      const url = new URL(String(entrada));
      const metodo = init?.method ?? 'GET';

      if (url.pathname.endsWith('/puntos/canje') && metodo === 'POST') {
        const cuerpo = JSON.parse(String(init?.body ?? '{}')) as unknown;
        if (opciones.alCanjear) return opciones.alCanjear(cuerpo);
        return respuestaJson(201, {
          canje: {
            movimientoId: 'm-canje',
            recompensaId: 1,
            puntosDescontados: 100,
            saldoRestante: 50,
          },
        });
      }

      if (url.pathname.endsWith('/puntos') && metodo === 'GET') {
        return respuestaJson(200, {
          saldoPuntos: opciones.saldo ?? 150,
          items: [],
          total: 0,
          page: 1,
          limit: 1,
        });
      }

      if (url.pathname.endsWith('/recompensas') && metodo === 'GET') {
        llamadasRecompensas += 1;
        if (opciones.recompensasRespuesta) {
          return opciones.recompensasRespuesta(llamadasRecompensas);
        }
        return respuestaJson(
          200,
          opciones.recompensas ?? {
            items: [recompensa(1, 'Café gratis', 100), recompensa(2, 'Kit ecológico', 300)],
            total: 2,
            page: 1,
            limit: 12,
          },
        );
      }

      return respuestaJson(404, { error: 'Ruta no encontrada.' });
    },
  );
  vi.stubGlobal('fetch', fetchSimulado);
  return fetchSimulado;
}

function llamadasCanje(fetchSimulado: ReturnType<typeof vi.fn>) {
  return fetchSimulado.mock.calls.filter(
    (llamada) =>
      String(llamada[0]).includes('/puntos/canje') &&
      (llamada[1] as RequestInit | undefined)?.method === 'POST',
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

describe('RecompensasPagina (/recompensas)', () => {
  it('muestra estado de carga mientras llegan recompensas y saldo', () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>(() => {})));
    montar();
    expect(screen.getByText('Cargando recompensas…')).toBeDefined();
  });

  it('muestra indicador "Te alcanza"/"Faltan X puntos" y deshabilita canje sin saldo', async () => {
    instalarFetch({
      saldo: 150,
      recompensas: {
        items: [recompensa(1, 'Café gratis', 100), recompensa(2, 'Kit ecológico', 300)],
        total: 2,
        page: 1,
        limit: 12,
      },
    });
    montar();

    expect(await screen.findByText('Café gratis')).toBeDefined();
    expect(screen.getByText('Kit ecológico')).toBeDefined();
    expect(screen.getByText('Te alcanza')).toBeDefined();
    expect(screen.getByText('Faltan 150 puntos')).toBeDefined();

    const botones = screen.getAllByRole('button', { name: 'Canjear' });
    expect(botones).toHaveLength(2);
    // El que no alcanza (Kit ecológico, segundo) está deshabilitado.
    expect((botones[0] as HTMLButtonElement).disabled).toBe(false);
    expect((botones[1] as HTMLButtonElement).disabled).toBe(true);
  });

  it('realiza el canje tras confirmar, actualiza el saldo y muestra aviso de éxito', async () => {
    const fetchSimulado = instalarFetch({
      saldo: 150,
      recompensas: {
        items: [recompensa(1, 'Café gratis', 100)],
        total: 1,
        page: 1,
        limit: 12,
      },
      alCanjear: () =>
        respuestaJson(201, {
          canje: {
            movimientoId: 'm-canje',
            recompensaId: 1,
            puntosDescontados: 100,
            saldoRestante: 50,
          },
        }),
    });
    montar();

    expect(await screen.findByText('Café gratis')).toBeDefined();
    // Saldo inicial visible.
    expect(screen.getByText('150')).toBeDefined();

    fireEvent.click(screen.getByRole('button', { name: 'Canjear' }));

    const dialogo = await screen.findByRole('dialog');
    expect(within(dialogo).getByText('¿Canjear por Café gratis?')).toBeDefined();
    expect(within(dialogo).getByText(/Se descontarán/)).toBeDefined();
    expect(within(dialogo).getByText(/Saldo restante estimado:/)).toBeDefined();
    expect(llamadasCanje(fetchSimulado)).toHaveLength(0);

    fireEvent.click(within(dialogo).getByRole('button', { name: 'Confirmar canje' }));

    expect(
      await screen.findByText('Canje realizado. Saldo restante: 50 puntos.'),
    ).toBeDefined();
    expect(screen.queryByRole('dialog')).toBeNull();
    // Saldo actualizado en la UI.
    expect(screen.getByText('50')).toBeDefined();

    const canjes = llamadasCanje(fetchSimulado);
    expect(canjes).toHaveLength(1);
    expect(JSON.parse(String((canjes[0]?.[1] as RequestInit).body))).toEqual({
      recompensaId: 1,
    });
  });

  it('muestra error 409 dentro del diálogo y no lo cierra', async () => {
    const fetchSimulado = instalarFetch({
      saldo: 150,
      recompensas: {
        items: [recompensa(1, 'Café gratis', 100)],
        total: 1,
        page: 1,
        limit: 12,
      },
      alCanjear: () =>
        respuestaJson(409, { error: 'Saldo insuficiente para canjear esta recompensa.' }),
    });
    montar();

    expect(await screen.findByText('Café gratis')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Canjear' }));
    const dialogo = await screen.findByRole('dialog');
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Confirmar canje' }));

    expect(
      await within(await screen.findByRole('dialog')).findByText(
        'Saldo insuficiente para canjear esta recompensa.',
      ),
    ).toBeDefined();
    // El diálogo sigue abierto.
    expect(screen.getByRole('dialog')).toBeDefined();
    expect(llamadasCanje(fetchSimulado)).toHaveLength(1);

    // El usuario puede cerrarlo.
    fireEvent.click(screen.getByRole('button', { name: 'Volver' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('muestra error 400 cuando la recompensa no está disponible', async () => {
    instalarFetch({
      saldo: 150,
      recompensas: {
        items: [recompensa(1, 'Café gratis', 100)],
        total: 1,
        page: 1,
        limit: 12,
      },
      alCanjear: () =>
        respuestaJson(400, { error: 'La recompensa no está disponible.' }),
    });
    montar();

    expect(await screen.findByText('Café gratis')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Canjear' }));
    const dialogo = await screen.findByRole('dialog');
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Confirmar canje' }));

    expect(
      await within(await screen.findByRole('dialog')).findByText(
        'La recompensa no está disponible.',
      ),
    ).toBeDefined();
    expect(screen.getByRole('dialog')).toBeDefined();
  });

  it('muestra estado vacío cuando no hay recompensas activas', async () => {
    instalarFetch({
      saldo: 0,
      recompensas: { items: [], total: 0, page: 1, limit: 12 },
    });
    montar();

    expect(await screen.findByText('No hay recompensas disponibles.')).toBeDefined();
    expect(
      screen.getByText('Vuelve pronto: se agregan nuevas recompensas.'),
    ).toBeDefined();
  });
});
