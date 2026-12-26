import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Rol } from '../../api/tipos';
import { SesionContexto, type ValorSesion } from '../../sesion/SesionContexto';
import { BarraSesion } from './BarraSesion';
import { EncabezadoPublico } from './EncabezadoPublico';
import { MarcoPagina } from './MarcoPagina';
import { Pie } from './Pie';

afterEach(() => {
  cleanup();
});

const usuarioDePrueba = (rol: Rol) => ({
  id: '11111111-1111-4111-8111-111111111111',
  nombre: 'Persona Prueba',
  correo: 'persona@ejemplo.com',
  telefono: '3001234567',
  rol,
  barrioId: 1,
  saldoPuntos: 120,
  activo: true,
  fechaRegistro: '2026-01-01T00:00:00.000Z',
});

function crearValorSesion(cambios: Partial<ValorSesion> = {}): ValorSesion {
  const usuario = cambios.usuario ?? null;
  return {
    usuario,
    cargando: false,
    iniciarSesion: vi.fn(async () => usuario ?? usuarioDePrueba('CIUDADANO')),
    registrarCuenta: vi.fn(async () => usuario ?? usuarioDePrueba('CIUDADANO')),
    cerrarSesion: vi.fn(async () => {}),
    cerrarSesionLocal: vi.fn(),
    actualizarPerfil: vi.fn(async () => usuario ?? usuarioDePrueba('CIUDADANO')),
    ...cambios,
  };
}

function montar(
  ui: ReactNode,
  opciones: { valor?: ValorSesion; ruta?: string } = {},
) {
  const valor = opciones.valor ?? crearValorSesion();
  return render(
    <SesionContexto.Provider value={valor}>
      <MemoryRouter initialEntries={[opciones.ruta ?? '/']}>{ui}</MemoryRouter>
    </SesionContexto.Provider>,
  );
}

describe('BarraSesion', () => {
  it('como visitante muestra Ingresar y Registrarse', () => {
    montar(<BarraSesion />);
    expect(
      screen.getByRole('link', { name: 'Ingresar' }).getAttribute('href'),
    ).toBe('/login');
    expect(
      screen.getByRole('link', { name: 'Registrarse' }).getAttribute('href'),
    ).toBe('/registro');
    expect(screen.queryByRole('button', { name: 'Cerrar sesión' })).toBeNull();
  });

  it('un CIUDADANO ve sus enlaces y puede cerrar sesión', () => {
    const cerrarSesion = vi.fn(async () => {});
    const valor = crearValorSesion({
      usuario: usuarioDePrueba('CIUDADANO'),
      cerrarSesion,
    });
    montar(<BarraSesion />, { valor, ruta: '/reportes' });

    const nav = screen.getByRole('navigation', { name: 'Principal' });
    expect(within(nav).getByRole('link', { name: 'Tablero' })).toBeDefined();
    expect(
      within(nav).getByRole('link', { name: 'Mis reportes' }).getAttribute(
        'aria-current',
      ),
    ).toBe('page');
    expect(within(nav).getByRole('link', { name: 'Puntos' })).toBeDefined();
    expect(
      within(nav).getByRole('link', { name: 'Recompensas' }),
    ).toBeDefined();
    expect(within(nav).getByRole('link', { name: 'Perfil' })).toBeDefined();
    expect(screen.getByText('CIUDADANO')).toBeDefined();

    fireEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }));
    expect(cerrarSesion).toHaveBeenCalledTimes(1);
  });

  it('un GESTOR ve Tablero, Recolecciones y Perfil', () => {
    montar(<BarraSesion />, {
      valor: crearValorSesion({ usuario: usuarioDePrueba('GESTOR') }),
    });
    const nav = screen.getByRole('navigation', { name: 'Principal' });
    expect(within(nav).getByRole('link', { name: 'Tablero' })).toBeDefined();
    expect(within(nav).getByRole('link', { name: 'Recolecciones' })).toBeDefined();
    expect(within(nav).getByRole('link', { name: 'Perfil' })).toBeDefined();
    expect(within(nav).queryByRole('link', { name: 'Mis reportes' })).toBeNull();
    expect(within(nav).queryByRole('link', { name: 'Puntos' })).toBeNull();
  });

  it('un ADMIN ve Tablero, Usuarios, Catálogos y Perfil (sin Recolecciones)', () => {
    montar(<BarraSesion />, {
      valor: crearValorSesion({ usuario: usuarioDePrueba('ADMIN') }),
    });
    const nav = screen.getByRole('navigation', { name: 'Principal' });
    expect(within(nav).getByRole('link', { name: 'Tablero' })).toBeDefined();
    expect(within(nav).getByRole('link', { name: 'Usuarios' })).toBeDefined();
    expect(within(nav).getByRole('link', { name: 'Catálogos' })).toBeDefined();
    expect(within(nav).getByRole('link', { name: 'Perfil' })).toBeDefined();
    expect(within(nav).queryByRole('link', { name: 'Recolecciones' })).toBeNull();
  });

  it('mientras restaura la sesión no muestra CTAs de visitante', () => {
    montar(<BarraSesion />, {
      valor: crearValorSesion({ cargando: true }),
    });
    expect(screen.queryByRole('link', { name: 'Ingresar' })).toBeNull();
  });
});

describe('EncabezadoPublico', () => {
  it('en la landing muestra el logo y las anclas de la página', () => {
    montar(<EncabezadoPublico />, { ruta: '/' });
    expect(
      screen.getByAltText('Reciclaje por Barrio — logo'),
    ).toBeDefined();
    expect(screen.queryByText('Tu barrio recicla, tu barrio gana')).toBeNull();
    expect(
      screen
        .getByRole('link', { name: 'Reciclaje por Barrio — inicio' })
        .getAttribute('href'),
    ).toBe('/');
    const nav = screen.getByRole('navigation', { name: 'Principal' });
    expect(
      within(nav).getByRole('link', { name: 'Tablero' }).getAttribute('href'),
    ).toBe('#tablero');
    expect(
      within(nav)
        .getByRole('link', { name: 'Guía de bolsas' })
        .getAttribute('href'),
    ).toBe('#guia');
    expect(
      within(nav).getByRole('link', { name: 'App' }).getAttribute('href'),
    ).toBe('#app');
  });

  it('abre y cierra el menú móvil con Escape, devolviendo el foco', () => {
    montar(<EncabezadoPublico />, { ruta: '/' });
    const boton = screen.getByRole('button', { name: 'Abrir menú' });
    expect(boton.getAttribute('aria-expanded')).toBe('false');

    fireEvent.click(boton);
    expect(
      screen.getByRole('button', { name: 'Cerrar menú' }).getAttribute(
        'aria-expanded',
      ),
    ).toBe('true');
    expect(
      screen.getByRole('navigation', { name: 'Navegación móvil' }),
    ).toBeDefined();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('navigation', { name: 'Navegación móvil' })).toBeNull();
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: 'Abrir menú' }),
    );
  });

  it('cierra el menú móvil al navegar desde una de sus opciones', () => {
    montar(<EncabezadoPublico />, { ruta: '/' });
    fireEvent.click(screen.getByRole('button', { name: 'Abrir menú' }));
    const navMovil = screen.getByRole('navigation', {
      name: 'Navegación móvil',
    });
    fireEvent.click(within(navMovil).getByRole('link', { name: 'Tablero' }));
    expect(screen.queryByRole('navigation', { name: 'Navegación móvil' })).toBeNull();
  });

  it('con sesión CIUDADANO en la landing muestra acceso a Mis reportes y perfil interactivo', () => {
    montar(<EncabezadoPublico />, {
      ruta: '/',
      valor: crearValorSesion({ usuario: usuarioDePrueba('CIUDADANO') }),
    });

    const nav = screen.getByRole('navigation', { name: 'Principal' });
    expect(
      within(nav).getByRole('link', { name: 'Mis reportes' }).getAttribute('href'),
    ).toBe('/reportes');

    expect(
      screen.getByRole('link', { name: 'Ir a mi perfil (Persona Prueba)' }).getAttribute('href'),
    ).toBe('/perfil');
  });
});

describe('Pie', () => {
  it('muestra enlaces de visitante, legal y créditos sobre fondo decorativo', () => {
    const { container } = montar(<Pie />);
    expect(screen.getByText('ReVita — Reciclaje por Barrio')).toBeDefined();
    expect(
      screen.getByRole('link', { name: 'Tratamiento de datos personales — Ley 1581' }).getAttribute(
        'href',
      ),
    ).toBe('/registro#tratamiento-datos');
    expect(screen.getByRole('link', { name: 'Ingresar' })).toBeDefined();
    expect(screen.getByRole('link', { name: 'Registrarse' })).toBeDefined();
    expect(screen.queryByRole('link', { name: 'Perfil' })).toBeNull();

    const fondo = container.querySelector('footer img[alt=""]');
    expect(fondo?.getAttribute('loading')).toBe('lazy');
    expect(fondo?.getAttribute('decoding')).toBe('async');
  });

  it('con sesión activa reemplaza Ingresar/Registrarse por Perfil', () => {
    montar(<Pie />, {
      valor: crearValorSesion({ usuario: usuarioDePrueba('CIUDADANO') }),
    });
    const navCuenta = screen.getByRole('navigation', { name: 'Cuenta' });
    expect(within(navCuenta).getByRole('link', { name: 'Perfil' })).toBeDefined();
    expect(within(navCuenta).queryByRole('link', { name: 'Ingresar' })).toBeNull();
  });
});

describe('MarcoPagina', () => {
  it('aplica el contenedor de 1152 px y fusiona clases', () => {
    render(
      <MarcoPagina className="py-16">
        <p>Contenido</p>
      </MarcoPagina>,
    );
    expect(screen.getByText('Contenido')).toBeDefined();
    const marco = screen.getByText('Contenido').parentElement;
    expect(marco?.className).toContain('max-w-contenedor');
    expect(marco?.className).toContain('px-4');
    expect(marco?.className).toContain('sm:px-6');
    expect(marco?.className).toContain('lg:px-8');
    expect(marco?.className).toContain('py-16');
  });
});
