import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Rol } from '../../api/tipos';
import { SesionContexto, type ValorSesion } from '../../sesion/SesionContexto';
import { TableroPagina } from './TableroPagina';

const respuestaJson = (estado: number, cuerpo: unknown): Response =>
  ({
    ok: estado >= 200 && estado < 300,
    status: estado,
    text: async () => JSON.stringify(cuerpo),
  }) as unknown as Response;

/** Datos reales del contrato `GET /tablero/publico` (RF18). */
const TABLERO = {
  totalKilos: 800.5,
  totalRecolecciones: 89,
  porBarrio: [
    {
      barrioId: 1,
      barrio: 'Barrio Norte',
      totalKilos: 456.2,
      totalRecolecciones: 34,
      materiales: [
        {
          materialId: 10,
          material: 'Plástico',
          totalKilos: 180.1,
          totalRecolecciones: 12,
        },
        {
          materialId: 11,
          material: 'Vidrio',
          totalKilos: 120,
          totalRecolecciones: 8,
        },
      ],
    },
    {
      barrioId: 2,
      barrio: 'Barrio Sur',
      totalKilos: 289,
      totalRecolecciones: 20,
      materiales: [
        {
          materialId: 12,
          material: 'Cartón',
          totalKilos: 289,
          totalRecolecciones: 20,
        },
      ],
    },
  ],
};

const TABLERO_VACIO = {
  totalKilos: 0,
  totalRecolecciones: 0,
  porBarrio: [],
};

function usuarioDePrueba(rol: Rol) {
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
  };
}

function crearValorSesionVisitante(): ValorSesion {
  const usuario = usuarioDePrueba('CIUDADANO');
  return {
    usuario: null,
    cargando: false,
    iniciarSesion: vi.fn(async () => usuario),
    registrarCuenta: vi.fn(async () => usuario),
    cerrarSesion: vi.fn(async () => {}),
    cerrarSesionLocal: vi.fn(),
    actualizarPerfil: vi.fn(async () => usuario),
  };
}

function montar(ui: ReactNode) {
  return render(
    <SesionContexto.Provider value={crearValorSesionVisitante()}>
      <MemoryRouter>{ui}</MemoryRouter>
    </SesionContexto.Provider>,
  );
}

/** Resuelve `GET /tablero/publico` y cualquier otra ruta en 404. */
function instalarFetchConTablero(tablero: unknown) {
  const fetchSimulado = vi.fn(
    async (entrada: RequestInfo | URL): Promise<Response> => {
      const url = String(entrada);
      if (url.includes('/tablero/publico')) {
        return respuestaJson(200, { tablero });
      }
      return respuestaJson(404, { error: 'Ruta no encontrada.' });
    },
  );
  vi.stubGlobal('fetch', fetchSimulado);
  return fetchSimulado;
}

beforeEach(() => {
  vi.unstubAllGlobals();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('TableroPagina (landing pública y Tablero RF18)', () => {
  it('avanza el carrusel automáticamente desde la primera lámina sin quedar pegado', async () => {
    vi.useFakeTimers();
    try {
      // prefers-reduced-motion desactivado.
      vi.stubGlobal(
        'matchMedia',
        vi.fn().mockImplementation((query: string) => ({
          matches: false,
          media: query,
          onchange: null,
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
          addListener: vi.fn(),
          removeListener: vi.fn(),
          dispatchEvent: vi.fn(),
        })),
      );
      instalarFetchConTablero(TABLERO_VACIO);
      montar(<TableroPagina />);

      const carrusel = screen.getByRole('region', { name: 'Materiales reciclables' });
      expect(carrusel.getAttribute('aria-roledescription')).toBe('carrusel');
      // Primera lámina activa al inicio.
      expect(
        screen.getByRole('button', { name: 'Ir a la lámina 1 de 5' }).getAttribute('aria-current'),
      ).toBe('true');

      // Primer cambio (~1500ms).
      await act(async () => {
        await vi.advanceTimersByTimeAsync(1600);
      });
      expect(
        screen.getByRole('button', { name: 'Ir a la lámina 2 de 5' }).getAttribute('aria-current'),
      ).toBe('true');

      // Siguientes cambios cada 3000ms.
      await act(async () => {
        await vi.advanceTimersByTimeAsync(3000);
      });
      expect(
        screen.getByRole('button', { name: 'Ir a la lámina 3 de 5' }).getAttribute('aria-current'),
      ).toBe('true');
    } finally {
      vi.useRealTimers();
      vi.unstubAllGlobals();
    }
  });

  it('muestra el estado de carga mientras la petición está pendiente', () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise<Response>(() => {})),
    );
    montar(<TableroPagina />);

    expect(screen.getByRole('status')).toBeDefined();
    expect(screen.queryByText('Ranking por barrio')).toBeNull();
  });

  it('renderiza totales, ranking, detalle por defecto y permite seleccionar un barrio', async () => {
    instalarFetchConTablero(TABLERO);
    montar(<TableroPagina />);

    // Cifras de los totales (Fraunces/tnum con unidad kg).
    expect(await screen.findByText('800,50 kg')).toBeDefined();
    expect(screen.getByText('89')).toBeDefined();
    expect(screen.getByText('2', { selector: 'dd' })).toBeDefined();
    expect(screen.getByText('barrios con recolección')).toBeDefined();

    // El ranking respeta el orden de la API y anuncia valores por aria-label.
    expect(
      screen.getByRole('button', {
        name: 'Barrio Norte: 456,2 kilos, 34 recolecciones',
      }),
    ).toBeDefined();
    expect(
      screen.getByRole('button', {
        name: 'Barrio Sur: 289,0 kilos, 20 recolecciones',
      }),
    ).toBeDefined();

    // La primera fila viene seleccionada por defecto.
    expect(
      await screen.findByRole('heading', { name: 'Barrio Norte' }),
    ).toBeDefined();

    // Seleccionar el segundo barrio actualiza el detalle sin recargar.
    fireEvent.click(
      screen.getByRole('button', {
        name: 'Barrio Sur: 289,0 kilos, 20 recolecciones',
      }),
    );
    expect(await screen.findByRole('heading', { name: 'Barrio Sur' })).toBeDefined();
    expect(screen.queryByRole('heading', { name: 'Barrio Norte' })).toBeNull();
  });

  it('muestra EstadoVacio cuando el tablero viene vacío', async () => {
    instalarFetchConTablero(TABLERO_VACIO);
    montar(<TableroPagina />);

    expect(
      await screen.findByText('Aún no hay recolecciones registradas'),
    ).toBeDefined();
    expect(
      screen.getByText(
        'Cuando los gestores registren la primera recolección, verás los totales y el ranking aquí.',
      ),
    ).toBeDefined();
    // Totales en 0 no se muestran como cifras decorativas.
    expect(screen.queryByText('0 kg')).toBeNull();
    expect(screen.queryByText('barrios con recolección')).toBeNull();
  });

  it('muestra EstadoError con el mensaje del backend y permite reintentar', async () => {
    let fallo = true;
    const fetchSimulado = vi.fn(
      async (entrada: RequestInfo | URL): Promise<Response> => {
        const url = String(entrada);
        if (url.includes('/tablero/publico')) {
          if (fallo) {
            return respuestaJson(500, { error: 'Sin datos disponibles.' });
          }
          return respuestaJson(200, { tablero: TABLERO });
        }
        return respuestaJson(404, { error: 'Ruta no encontrada.' });
      },
    );
    vi.stubGlobal('fetch', fetchSimulado);
    montar(<TableroPagina />);

    expect(
      await screen.findByText('Sin datos disponibles.'),
    ).toBeDefined();
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeDefined();

    // Reintento: la segunda llamada responde con datos reales.
    fallo = false;
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByText('800,50 kg')).toBeDefined();
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
  });
});
