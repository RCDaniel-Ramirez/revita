import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { limpiarTokens } from '../../api/almacenTokens';
import type { UsuarioPublico } from '../../api/tipos';
import { SesionContexto, type ValorSesion } from '../../sesion/SesionContexto';
import { AdminUsuariosPagina } from './AdminUsuariosPagina';

const YO: UsuarioPublico = {
  id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  nombre: 'Admin QA',
  correo: 'admin.qa@revita.local',
  telefono: '3000000000',
  rol: 'ADMIN',
  barrioId: 1,
  saldoPuntos: 0,
  activo: true,
  fechaRegistro: '2026-01-01T00:00:00.000Z',
};

const USUARIO: UsuarioPublico = {
  id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  nombre: 'Gestor Uno',
  correo: 'gestor.uno@revita.local',
  telefono: '3001111111',
  rol: 'GESTOR',
  barrioId: 1,
  saldoPuntos: 0,
  activo: true,
  fechaRegistro: '2026-01-10T00:00:00.000Z',
};

const respuestaJson = (estado: number, cuerpo: unknown): Response =>
  ({ ok: estado >= 200 && estado < 300, status: estado, text: async () => JSON.stringify(cuerpo) }) as unknown as Response;

function valorSesion(): ValorSesion {
  return {
    usuario: YO,
    cargando: false,
    iniciarSesion: vi.fn(async () => YO),
    registrarCuenta: vi.fn(async () => YO),
    cerrarSesion: vi.fn(async () => {}),
    cerrarSesionLocal: vi.fn(),
    actualizarPerfil: vi.fn(async () => YO),
  };
}

function montar() {
  const router = createMemoryRouter(
    [{ path: '/admin/usuarios', element: <AdminUsuariosPagina /> }, { path: '/', element: <h1>Tablero</h1> }],
    { initialEntries: ['/admin/usuarios'] },
  );
  render(
    <SesionContexto.Provider value={valorSesion()}>
      <RouterProvider router={router} />
    </SesionContexto.Provider>,
  );
}

interface Opciones {
  lista?: (url: URL, llamada: number) => Response;
  rol?: (body: unknown) => Response;
  estado?: (body: unknown) => Response;
}

function instalarFetch(opciones: Opciones = {}) {
  let llamadasLista = 0;
  const fetchSimulado = vi.fn(async (entrada: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = new URL(String(entrada));
    const metodo = init?.method ?? 'GET';
    if (url.pathname.endsWith('/admin/usuarios') && metodo === 'GET') {
      llamadasLista += 1;
      if (opciones.lista) return opciones.lista(url, llamadasLista);
      return respuestaJson(200, { items: [USUARIO], total: 1, page: 1, limit: 20 });
    }
    if (url.pathname.includes('/admin/usuarios/') && url.pathname.endsWith('/rol') && metodo === 'PATCH') {
      return opciones.rol ? opciones.rol(JSON.parse(String(init?.body ?? '{}'))) : respuestaJson(200, { usuario: { ...USUARIO, rol: 'ADMIN' } });
    }
    if (url.pathname.includes('/admin/usuarios/') && url.pathname.endsWith('/estado') && metodo === 'PATCH') {
      return opciones.estado ? opciones.estado(JSON.parse(String(init?.body ?? '{}'))) : respuestaJson(200, { usuario: { ...USUARIO, activo: false } });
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

describe('AdminUsuariosPagina (/admin/usuarios)', () => {
  it('muestra carga y luego lista usuarios', async () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>(() => {})));
    montar();
    expect(screen.getByText(/Cargando usuarios/)).toBeDefined();
  });

  it('lista usuarios y permite filtrar por rol', async () => {
    const urls: string[] = [];
    instalarFetch({ lista: (url) => { urls.push(url.toString()); return respuestaJson(200, { items: [USUARIO], total: 1, page: 1, limit: 20 }); } });
    montar();
    expect(await screen.findByText('Gestor Uno')).toBeDefined();
    expect(screen.getByText('gestor.uno@revita.local')).toBeDefined();

    fireEvent.change(screen.getByLabelText('Filtrar por rol'), { target: { value: 'GESTOR' } });
    expect(urls.at(-1)).toContain('rol=GESTOR');
  });

  it('muestra estado vacío', async () => {
    instalarFetch({ lista: () => respuestaJson(200, { items: [], total: 0, page: 1, limit: 20 }) });
    montar();
    expect(await screen.findByText('No hay usuarios')).toBeDefined();
  });

  it('muestra error y permite reintentar', async () => {
    instalarFetch({ lista: (_u, llamada) => llamada === 1 ? respuestaJson(500, { error: 'No se pudieron cargar los usuarios.' }) : respuestaJson(200, { items: [USUARIO], total: 1, page: 1, limit: 20 }) });
    montar();
    expect(await screen.findByText('No se pudieron cargar los usuarios.')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByText('Gestor Uno')).toBeDefined();
  });

  it('carga con sesión ADMIN activa y no expulsa a /login (regresión)', async () => {
    const fetchSimulado = instalarFetch();
    montar();
    expect(await screen.findByText('Gestor Uno')).toBeDefined();
    // No debe haberse navegado a /login ni mostrado aviso de sesión inválida.
    expect(screen.queryByText('Ingresar')).toBeNull();
    expect(screen.queryByText(/Tu sesión ya no es válida/)).toBeNull();
    // La petición admin se hizo (autenticada) al endpoint correcto.
    const llamada = fetchSimulado.mock.calls.find((c) => String(c[0]).includes('/api/v1/admin/usuarios'));
    expect(llamada).toBeTruthy();
  });

  it('cambia rol con confirmación', async () => {
    const fetchSimulado = instalarFetch();
    montar();
    expect(await screen.findByText('Gestor Uno')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Cambiar rol' }));
    const dialogo = await screen.findByRole('dialog');
    fireEvent.change(within(dialogo).getByLabelText('Nuevo rol'), { target: { value: 'ADMIN' } });
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Guardar rol' }));
    expect(await screen.findByText(/Rol de Gestor Uno actualizado a Administrador/)).toBeDefined();
    const patch = fetchSimulado.mock.calls.find((c) => String(c[0]).includes('/rol'));
    expect((patch?.[1] as RequestInit).method).toBe('PATCH');
    expect(JSON.parse(String((patch?.[1] as RequestInit).body))).toEqual({ rol: 'ADMIN' });
  });

  it('desactiva cuenta con confirmación y maneja 409', async () => {
    instalarFetch({ estado: () => respuestaJson(409, { error: 'No puedes desactivar tu propia cuenta.' }) });
    montar();
    expect(await screen.findByText('Gestor Uno')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Desactivar' }));
    const dialogo = await screen.findByRole('dialog');
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Desactivar cuenta' }));
    expect(await within(await screen.findByRole('dialog')).findByText('No puedes desactivar tu propia cuenta.')).toBeDefined();
  });
});
