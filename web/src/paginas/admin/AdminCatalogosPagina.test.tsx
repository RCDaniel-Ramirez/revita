import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { limpiarTokens } from '../../api/almacenTokens';
import type { UsuarioPublico } from '../../api/tipos';
import { SesionContexto, type ValorSesion } from '../../sesion/SesionContexto';
import { AdminCatalogosPagina } from './AdminCatalogosPagina';

const ADMIN: UsuarioPublico = {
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

const respuestaJson = (estado: number, cuerpo: unknown): Response =>
  ({ ok: estado >= 200 && estado < 300, status: estado, text: async () => JSON.stringify(cuerpo) }) as unknown as Response;

function valorSesion(): ValorSesion {
  return { usuario: ADMIN, cargando: false, iniciarSesion: vi.fn(async () => ADMIN), registrarCuenta: vi.fn(async () => ADMIN), cerrarSesion: vi.fn(async () => {}), cerrarSesionLocal: vi.fn(), actualizarPerfil: vi.fn(async () => ADMIN) };
}

function montar() {
  const router = createMemoryRouter([{ path: '/admin/catalogos', element: <AdminCatalogosPagina /> }], { initialEntries: ['/admin/catalogos'] });
  render(<SesionContexto.Provider value={valorSesion()}><RouterProvider router={router} /></SesionContexto.Provider>);
}

function instalarFetch() {
  const barrios = [{ id: 1, nombre: 'Centro', activo: true }];
  const materiales = [{ id: 10, nombre: 'Plástico', puntosPorKilo: 12, activo: true }];
  const recompensas = [{ id: 5, nombre: 'Bono', descripcion: 'Desc', costoPuntos: 100, activo: true }];

  const fetchSimulado = vi.fn(async (entrada: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = new URL(String(entrada));
    const metodo = init?.method ?? 'GET';
    const body = init?.body ? JSON.parse(String(init.body)) : null;

    if (url.pathname.endsWith('/admin/barrios') && metodo === 'GET') return respuestaJson(200, { items: barrios, total: barrios.length, page: 1, limit: 20 });
    if (url.pathname.endsWith('/admin/barrios') && metodo === 'POST') {
      if (body?.nombre === 'Duplicado') return respuestaJson(409, { error: 'Ya existe un barrio con ese nombre.' });
      barrios.push({ id: 2, nombre: body.nombre, activo: true });
      return respuestaJson(201, { barrio: { id: 2, nombre: body.nombre, activo: true } });
    }
    if (/\/admin\/barrios\/\d+\/estado$/.test(url.pathname) && metodo === 'PATCH') return respuestaJson(200, { barrio: { ...barrios[0], activo: body.activo } });
    if (/\/admin\/barrios\/\d+$/.test(url.pathname) && metodo === 'PATCH') return respuestaJson(200, { barrio: { ...barrios[0], nombre: body.nombre } });

    if (url.pathname.endsWith('/admin/materiales') && metodo === 'GET') return respuestaJson(200, { items: materiales, total: 1, page: 1, limit: 20 });
    if (url.pathname.endsWith('/admin/materiales') && metodo === 'POST') return respuestaJson(201, { material: { id: 11, ...body, activo: true } });
    if (/\/admin\/materiales\/\d+\/estado$/.test(url.pathname) && metodo === 'PATCH') return respuestaJson(200, { material: { ...materiales[0], activo: body.activo } });
    if (/\/admin\/materiales\/\d+$/.test(url.pathname) && metodo === 'PATCH') return respuestaJson(200, { material: { ...materiales[0], ...body } });

    if (url.pathname.endsWith('/admin/recompensas') && metodo === 'GET') return respuestaJson(200, { items: recompensas, total: 1, page: 1, limit: 20 });
    if (url.pathname.endsWith('/admin/recompensas') && metodo === 'POST') return respuestaJson(201, { recompensa: { id: 6, ...body, activo: true } });
    if (/\/admin\/recompensas\/\d+\/estado$/.test(url.pathname) && metodo === 'PATCH') return respuestaJson(200, { recompensa: { ...recompensas[0], activo: body.activo } });
    if (/\/admin\/recompensas\/\d+$/.test(url.pathname) && metodo === 'PATCH') return respuestaJson(200, { recompensa: { ...recompensas[0], ...body } });

    return respuestaJson(404, { error: 'Ruta no encontrada.' });
  });
  vi.stubGlobal('fetch', fetchSimulado);
  return fetchSimulado;
}

beforeEach(() => { limpiarTokens(); localStorage.clear(); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); limpiarTokens(); localStorage.clear(); });

describe('AdminCatalogosPagina (/admin/catalogos)', () => {
  it('lista barrios y permite crear uno', async () => {
    const fetchSimulado = instalarFetch();
    montar();
    expect(await screen.findByText('Centro')).toBeDefined();

    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Norte' } });
    fireEvent.click(screen.getByRole('button', { name: 'Crear barrio' }));

    expect(await screen.findByText('Barrio creado.')).toBeDefined();
    const post = fetchSimulado.mock.calls.find((c) => String(c[0]).endsWith('/admin/barrios') && (c[1] as RequestInit | undefined)?.method === 'POST');
    expect(JSON.parse(String((post?.[1] as RequestInit).body))).toEqual({ nombre: 'Norte' });
  });

  it('muestra error 409 al crear barrio duplicado', async () => {
    instalarFetch();
    montar();
    await screen.findByText('Centro');
    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Duplicado' } });
    fireEvent.click(screen.getByRole('button', { name: 'Crear barrio' }));
    expect(await screen.findByText('Ya existe un barrio con ese nombre.')).toBeDefined();
  });

  it('cambia a materiales y muestra tasa de puntos', async () => {
    instalarFetch();
    montar();
    await screen.findByText('Centro');
    fireEvent.click(screen.getByRole('tab', { name: 'Materiales' }));
    expect(await screen.findByText('Plástico')).toBeDefined();
    expect(screen.getByText(/puntos\/kg/i)).toBeDefined();
  });

  it('cambia a recompensas y permite desactivar con confirmación', async () => {
    instalarFetch();
    montar();
    await screen.findByText('Centro');
    fireEvent.click(screen.getByRole('tab', { name: 'Recompensas' }));
    expect(await screen.findByText('Bono')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Desactivar' }));
    const dialogo = await screen.findByRole('dialog');
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Desactivar' }));
    expect(await screen.findByText('Recompensa desactivada.')).toBeDefined();
  });
});
