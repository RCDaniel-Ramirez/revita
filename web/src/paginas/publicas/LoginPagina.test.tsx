import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ErrorApi, MENSAJE_RATE_LIMIT } from '../../api/clienteHttp';
import type { Rol, UsuarioPublico } from '../../api/tipos';
import { SesionContexto, type ValorSesion } from '../../sesion/SesionContexto';
import {
  consumirMotivoCierreSesion,
  emitirEventoSesion,
} from '../../sesion/eventos';
import { LoginPagina } from './LoginPagina';

function usuarioDePrueba(rol: Rol = 'CIUDADANO'): UsuarioPublico {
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
      { path: '/login', element: <LoginPagina /> },
      { path: '/registro', element: <h1>Crear cuenta</h1> },
      { path: '/reportes', element: <h1>Mis reportes</h1> },
      { path: '/recolecciones', element: <h1>Recolecciones</h1> },
      { path: '/perfil', element: <h1>Mi perfil</h1> },
      { path: '/', element: <h1>Tablero</h1> },
    ],
    { initialEntries: [opciones.entrada ?? '/login'] },
  );

  render(
    <SesionContexto.Provider value={valor}>
      <RouterProvider router={router} />
    </SesionContexto.Provider>,
  );

  return { router, valor };
}

function llenarCredenciales(
  correo = 'persona@ejemplo.com',
  password = 'clave1234',
): void {
  fireEvent.change(screen.getByLabelText('Correo'), {
    target: { value: correo },
  });
  fireEvent.change(screen.getByLabelText('Contraseña'), {
    target: { value: password },
  });
}

function enviar(): void {
  fireEvent.click(screen.getByRole('button', { name: 'Ingresar' }));
}

beforeEach(() => {
  consumirMotivoCierreSesion();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  consumirMotivoCierreSesion();
});

describe('LoginPagina (/login)', () => {
  it('valida correo y contraseña con Zod antes de llamar a la API', () => {
    const iniciarSesion = vi.fn(async () => usuarioDePrueba('CIUDADANO'));
    montar({ valor: crearValorSesion({ iniciarSesion }) });

    enviar();

    expect(screen.getByText('El correo es obligatorio.')).toBeDefined();
    expect(screen.getByText('La contraseña es obligatoria.')).toBeDefined();
    expect(iniciarSesion).not.toHaveBeenCalled();
  });

  it('inicia sesión como CIUDADANO y entra a /reportes', async () => {
    const iniciarSesion = vi.fn(async () => usuarioDePrueba('CIUDADANO'));
    const { router } = montar({ valor: crearValorSesion({ iniciarSesion }) });

    llenarCredenciales('Persona@Ejemplo.com', 'clave1234');
    enviar();

    expect(
      await screen.findByRole('heading', { name: 'Mis reportes' }),
    ).toBeDefined();
    expect(router.state.location.pathname).toBe('/reportes');
    expect(iniciarSesion).toHaveBeenCalledWith({
      correo: 'persona@ejemplo.com',
      password: 'clave1234',
    });
  });

  it('respeta el destino pendiente (state.desde) tras iniciar sesión', async () => {
    const iniciarSesion = vi.fn(async () => usuarioDePrueba('CIUDADANO'));
    const { router } = montar({
      valor: crearValorSesion({ iniciarSesion }),
      entrada: { pathname: '/login', state: { desde: '/perfil' } },
    });

    llenarCredenciales();
    enviar();

    expect(
      await screen.findByRole('heading', { name: 'Mi perfil' }),
    ).toBeDefined();
    expect(router.state.location.pathname).toBe('/perfil');
  });

  it('ignora destinos pendientes externos o de invitado', async () => {
    const iniciarSesion = vi.fn(async () => usuarioDePrueba('CIUDADANO'));
    const { router } = montar({
      valor: crearValorSesion({ iniciarSesion }),
      entrada: {
        pathname: '/login',
        state: { desde: '//malicioso.example/ruta' },
      },
    });

    llenarCredenciales();
    enviar();

    expect(
      await screen.findByRole('heading', { name: 'Mis reportes' }),
    ).toBeDefined();
    expect(router.state.location.pathname).toBe('/reportes');
  });

  it('redirige a /recolecciones cuando el rol es GESTOR', async () => {
    const iniciarSesion = vi.fn(async () => usuarioDePrueba('GESTOR'));
    const { router } = montar({ valor: crearValorSesion({ iniciarSesion }) });

    llenarCredenciales();
    enviar();

    expect(
      await screen.findByRole('heading', { name: 'Recolecciones' }),
    ).toBeDefined();
    expect(router.state.location.pathname).toBe('/recolecciones');
  });

  it('si ya hay sesión redirige sin mostrar el formulario', async () => {
    const { router } = montar({
      valor: crearValorSesion({ usuario: usuarioDePrueba('CIUDADANO') }),
    });

    expect(
      await screen.findByRole('heading', { name: 'Mis reportes' }),
    ).toBeDefined();
    expect(router.state.location.pathname).toBe('/reportes');
    expect(screen.queryByRole('heading', { name: 'Ingresar' })).toBeNull();
  });

  it.each([
    [401, 'Credenciales inválidas.'],
    [403, 'La cuenta está desactivada. Contacte a un administrador.'],
  ] as const)(
    'muestra el mensaje de error real para %i',
    async (estado, mensajeEsperado) => {
      const iniciarSesion = vi.fn(async () => {
        throw new ErrorApi('Mensaje del backend.', { estado });
      });
      montar({ valor: crearValorSesion({ iniciarSesion }) });

      llenarCredenciales();
      enviar();

      expect(await screen.findByText(mensajeEsperado)).toBeDefined();
      expect(iniciarSesion).toHaveBeenCalledTimes(1);
    },
  );

  it('muestra el mensaje fijo de rate limit para 429', async () => {
    const iniciarSesion = vi.fn(async () => {
      throw new ErrorApi('Texto plano del limitador.', { estado: 429 });
    });
    montar({ valor: crearValorSesion({ iniciarSesion }) });

    llenarCredenciales();
    enviar();

    expect(await screen.findByText(MENSAJE_RATE_LIMIT)).toBeDefined();
  });

  it('muestra el aviso al llegar desde un cambio de contraseña (H-05)', async () => {
    emitirEventoSesion('cierreSesion', { motivo: 'contrasenaCambiada' });
    montar();

    expect(
      await screen.findByText('Contraseña actualizada. Inicia sesión de nuevo.'),
    ).toBeDefined();
  });

  it.each([
    ['expirada', 'Tu sesión expiró. Inicia sesión para continuar.'],
    ['revalidacion', 'Tu sesión ya no es válida. Inicia sesión para continuar.'],
  ] as const)(
    'muestra el aviso cuando ocurre un cierre forzado (%s) con /login montado',
    async (motivo, mensaje) => {
      montar();

      act(() => {
        emitirEventoSesion('cierreSesion', { motivo });
      });

      expect(await screen.findByText(mensaje)).toBeDefined();
    },
  );
});
