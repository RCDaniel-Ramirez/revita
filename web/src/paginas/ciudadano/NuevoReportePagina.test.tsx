import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { limpiarTokens } from '../../api/almacenTokens';
import { MENSAJE_RATE_LIMIT } from '../../api/clienteHttp';
import type {
  MaterialPublico,
  ReportePublico,
  Rol,
  UsuarioPublico,
} from '../../api/tipos';
import {
  SesionContexto,
  type ValorSesion,
} from '../../sesion/SesionContexto';
import {
  esNombreMaterialOtros,
  TAMANO_MAXIMO_FOTO,
} from '../../componentes/reportes/FormularioReporte';
import { NuevoReportePagina } from './NuevoReportePagina';

const MATERIALES: MaterialPublico[] = [
  { id: 10, nombre: 'Plástico', puntosPorKilo: 3, activo: true },
  { id: 11, nombre: 'Vidrio', puntosPorKilo: 2, activo: true },
  { id: 13, nombre: 'Otros', puntosPorKilo: 1, activo: true },
  { id: 12, nombre: 'Material inactivo', puntosPorKilo: 1, activo: false },
];

const REPORTE_CREADO: ReportePublico = {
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
};

const respuestaJson = (estado: number, cuerpo: unknown): Response =>
  ({
    ok: estado >= 200 && estado < 300,
    status: estado,
    text: async () => JSON.stringify(cuerpo),
  }) as unknown as Response;

function usuarioDePrueba(
  rol: Rol = 'CIUDADANO',
  cambios: Partial<UsuarioPublico> = {},
): UsuarioPublico {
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
    ...cambios,
  };
}

function crearValorSesion(usuario = usuarioDePrueba()): ValorSesion {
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

function montar(opciones: { usuario?: UsuarioPublico } = {}) {
  const valor = crearValorSesion(opciones.usuario);
  const router = createMemoryRouter(
    [
      { path: '/reportes/nuevo', element: <NuevoReportePagina /> },
      { path: '/reportes', element: <h1>Mis reportes</h1> },
      { path: '/', element: <h1>Tablero</h1> },
    ],
    { initialEntries: ['/reportes/nuevo'] },
  );

  render(
    <SesionContexto.Provider value={valor}>
      <RouterProvider router={router} />
    </SesionContexto.Provider>,
  );

  return { router, valor };
}

interface OpcionesFetch {
  materiales?: MaterialPublico[];
  catalogo?: (llamada: number) => Response;
  alCrear?: (init?: RequestInit) => Response | Promise<Response>;
}

function instalarFetch(opciones: OpcionesFetch = {}) {
  let llamadasCatalogo = 0;
  const fetchSimulado = vi.fn(
    async (
      entrada: RequestInfo | URL,
      init?: RequestInit,
    ): Promise<Response> => {
      const url = String(entrada);
      if (url.includes('/catalogo/materiales')) {
        llamadasCatalogo += 1;
        if (opciones.catalogo) return opciones.catalogo(llamadasCatalogo);
        return respuestaJson(200, { items: opciones.materiales ?? MATERIALES });
      }
      if (url.endsWith('/reportes') && init?.method === 'POST') {
        if (opciones.alCrear) return opciones.alCrear(init);
        return respuestaJson(201, { reporte: REPORTE_CREADO });
      }
      return respuestaJson(404, { error: 'Ruta no encontrada.' });
    },
  );
  vi.stubGlobal('fetch', fetchSimulado);
  return fetchSimulado;
}

type LlamadaCrear = [RequestInfo | URL, RequestInit | undefined];

function llamadaCrearReporte(
  fetchSimulado: ReturnType<typeof vi.fn>,
): LlamadaCrear | undefined {
  return fetchSimulado.mock.calls.find(
    (llamada) =>
      String(llamada[0]).endsWith('/reportes') &&
      (llamada[1] as RequestInit | undefined)?.method === 'POST',
  ) as LlamadaCrear | undefined;
}

function crearArchivo(
  nombre = 'foto.jpg',
  tipo = 'image/jpeg',
  bytes = 1024,
): File {
  return new File([new Uint8Array(bytes)], nombre, { type: tipo });
}

function seleccionarFoto(archivo: File): void {
  const input = screen.getByLabelText('Fotografía (opcional)') as HTMLInputElement;
  fireEvent.change(input, { target: { files: [archivo] } });
}

function enviarFormulario(): void {
  fireEvent.click(screen.getByRole('button', { name: 'Enviar reporte' }));
}

beforeEach(() => {
  limpiarTokens();
  localStorage.clear();
  Object.defineProperty(URL, 'createObjectURL', {
    value: vi.fn(() => 'blob:foto'),
    configurable: true,
    writable: true,
  });
  Object.defineProperty(URL, 'revokeObjectURL', {
    value: vi.fn(),
    configurable: true,
    writable: true,
  });
  Object.defineProperty(navigator, 'geolocation', {
    value: undefined,
    configurable: true,
    writable: true,
  });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  limpiarTokens();
  localStorage.clear();
});

describe('NuevoReportePagina (/reportes/nuevo)', () => {
  it('muestra "Cargando materiales…" mientras llega el catálogo', () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise<Response>(() => {})),
    );
    montar();

    expect(screen.getByText('Cargando materiales…')).toBeDefined();
    expect(screen.getByText('El barrio se toma de tu perfil. Puedes cambiarlo en Perfil.')).toBeDefined();
  });

  it('muestra solo materiales activos con sus puntos por kilo visibles', async () => {
    instalarFetch();
    montar();

    expect(
      await screen.findByRole('option', { name: 'Plástico — 3 puntos/kg' }),
    ).toBeDefined();
    expect(
      screen.getByRole('option', { name: 'Vidrio — 2 puntos/kg' }),
    ).toBeDefined();
    expect(screen.queryByRole('option', { name: /Material inactivo/ })).toBeNull();
  });

  it('muestra el error del catálogo con Reintentar y recarga los materiales', async () => {
    const fetchSimulado = instalarFetch({
      catalogo: (llamada) =>
        llamada === 1
          ? respuestaJson(500, {
              error: 'No se pudieron cargar los materiales.',
            })
          : respuestaJson(200, { items: MATERIALES }),
    });
    montar();

    expect(
      await screen.findByText('No se pudieron cargar los materiales.'),
    ).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(
      await screen.findByRole('option', { name: 'Plástico — 3 puntos/kg' }),
    ).toBeDefined();
    expect(
      fetchSimulado.mock.calls.filter(([url]) =>
        String(url).includes('/catalogo/materiales'),
      ),
    ).toHaveLength(2);
  });

  it('muestra el estado vacío cuando no hay materiales activos', async () => {
    instalarFetch({
      materiales: [
        { id: 12, nombre: 'Material inactivo', puntosPorKilo: 1, activo: false },
      ],
    });
    montar();

    expect(
      await screen.findByText('No hay materiales disponibles'),
    ).toBeDefined();
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeDefined();
    expect(screen.queryByLabelText('Material')).toBeNull();
  });

  it('reconoce el material "Otros" sin importar mayúsculas ni tildes', () => {
    expect(esNombreMaterialOtros('otros')).toBe(true);
    expect(esNombreMaterialOtros('Otros')).toBe(true);
    expect(esNombreMaterialOtros('ÓTROS')).toBe(true);
    expect(esNombreMaterialOtros('Plástico')).toBe(false);
  });

  it('exige el material antes de enviar y deja la fotografía como opcional', async () => {
    const fetchSimulado = instalarFetch();
    montar();
    await screen.findByRole('option', { name: 'Plástico — 3 puntos/kg' });

    expect(screen.getByLabelText('Fotografía (opcional)')).toBeDefined();
    enviarFormulario();

    expect(
      screen.queryByText('La fotografía del material es obligatoria.'),
    ).toBeNull();
    expect(screen.getByText('Debe indicar un material válido.')).toBeDefined();
    expect(llamadaCrearReporte(fetchSimulado)).toBeUndefined();
  });

  it('envía un reporte sin fotografía y omite el campo foto del FormData', async () => {
    const fetchSimulado = instalarFetch();
    const { router } = montar();
    await screen.findByRole('option', { name: 'Plástico — 3 puntos/kg' });

    fireEvent.change(screen.getByLabelText('Material'), {
      target: { value: '10' },
    });
    enviarFormulario();

    await screen.findByRole('heading', { name: 'Mis reportes' });
    expect(router.state.location.pathname).toBe('/reportes');
    const formulario = (llamadaCrearReporte(fetchSimulado)?.[1] as RequestInit)
      .body as FormData;
    expect(formulario.has('foto')).toBe(false);
    expect(formulario.get('materialId')).toBe('10');
  });

  it('prellena la dirección del perfil y permite editarla antes de enviar', async () => {
    const fetchSimulado = instalarFetch();
    montar({
      usuario: usuarioDePrueba('CIUDADANO', { direccion: 'Calle 10 #5-20' }),
    });
    await screen.findByRole('option', { name: 'Plástico — 3 puntos/kg' });

    const campoDireccion = screen.getByLabelText('Dirección') as HTMLInputElement;
    expect(campoDireccion.value).toBe('Calle 10 #5-20');
    fireEvent.change(campoDireccion, {
      target: { value: '  Carrera 7 #1-2  ' },
    });
    fireEvent.change(screen.getByLabelText('Material'), {
      target: { value: '10' },
    });
    enviarFormulario();

    await screen.findByRole('heading', { name: 'Mis reportes' });
    const formulario = (llamadaCrearReporte(fetchSimulado)?.[1] as RequestInit)
      .body as FormData;
    expect(formulario.get('direccion')).toBe('Carrera 7 #1-2');
    expect(formulario.has('foto')).toBe(false);
  });

  it('al elegir el material "Otros" destaca y exige la descripción', async () => {
    const fetchSimulado = instalarFetch();
    montar();
    await screen.findByRole('option', { name: 'Otros — 1 puntos/kg' });

    fireEvent.change(screen.getByLabelText('Material'), {
      target: { value: '13' },
    });
    const campoDescripcion = screen.getByLabelText(
      "Describe qué material quieres entregar (requerido para 'Otros')",
    );
    expect(campoDescripcion.getAttribute('placeholder')).toBe(
      "Describe qué material quieres entregar (requerido para 'Otros')",
    );

    enviarFormulario();
    expect(
      screen.getByText("Describe qué material quieres entregar para 'Otros'."),
    ).toBeDefined();
    expect(llamadaCrearReporte(fetchSimulado)).toBeUndefined();

    fireEvent.change(campoDescripcion, {
      target: { value: 'Ropa usada' },
    });
    enviarFormulario();

    await screen.findByRole('heading', { name: 'Mis reportes' });
    const formulario = (llamadaCrearReporte(fetchSimulado)?.[1] as RequestInit)
      .body as FormData;
    expect(formulario.get('descripcion')).toBe('Ropa usada');
  });

  it('rechaza archivos que no son JPG o PNG antes de enviar', async () => {
    const fetchSimulado = instalarFetch();
    montar();
    await screen.findByRole('option', { name: 'Plástico — 3 puntos/kg' });

    seleccionarFoto(crearArchivo('foto.gif', 'image/gif'));

    expect(
      screen.getByText(
        'Formato no permitido. Solo se aceptan imágenes JPG o PNG.',
      ),
    ).toBeDefined();
    expect(
      screen.queryByAltText('Vista previa de la fotografía seleccionada'),
    ).toBeNull();

    fireEvent.change(screen.getByLabelText('Material'), {
      target: { value: '10' },
    });
    enviarFormulario();

    expect(
      screen.getByText(
        'Formato no permitido. Solo se aceptan imágenes JPG o PNG.',
      ),
    ).toBeDefined();
    expect(llamadaCrearReporte(fetchSimulado)).toBeUndefined();
  });

  it('rechaza fotografías de más de 5 MB antes de enviar', async () => {
    const fetchSimulado = instalarFetch();
    montar();
    await screen.findByRole('option', { name: 'Plástico — 3 puntos/kg' });

    seleccionarFoto(
      crearArchivo('grande.jpg', 'image/jpeg', TAMANO_MAXIMO_FOTO + 1),
    );

    expect(
      screen.getByText('La fotografía supera el tamaño máximo permitido.'),
    ).toBeDefined();
    expect(
      screen.queryByAltText('Vista previa de la fotografía seleccionada'),
    ).toBeNull();

    fireEvent.change(screen.getByLabelText('Material'), {
      target: { value: '10' },
    });
    enviarFormulario();

    expect(llamadaCrearReporte(fetchSimulado)).toBeUndefined();
  });

  it('muestra la vista previa, el contador de descripción y envía FormData con 201', async () => {
    const fetchSimulado = instalarFetch();
    const { router } = montar();
    await screen.findByRole('option', { name: 'Plástico — 3 puntos/kg' });

    expect(screen.getByText('0/500')).toBeDefined();
    seleccionarFoto(crearArchivo('foto.jpg'));
    const vistaPrevia = await screen.findByAltText(
      'Vista previa de la fotografía seleccionada',
    );
    expect(vistaPrevia.getAttribute('src')).toBe('blob:foto');

    fireEvent.change(screen.getByLabelText('Material'), {
      target: { value: '10' },
    });
    fireEvent.change(screen.getByLabelText('Descripción (opcional)'), {
      target: { value: 'Bolsa llena' },
    });
    expect(screen.getByText('11/500')).toBeDefined();

    enviarFormulario();

    expect(
      await screen.findByRole('heading', { name: 'Mis reportes' }),
    ).toBeDefined();
    expect(router.state.location.pathname).toBe('/reportes');
    expect(router.state.location.state).toEqual({ aviso: 'Reporte enviado.' });

    const llamada = llamadaCrearReporte(fetchSimulado);
    expect(llamada).toBeDefined();
    const cuerpo = (llamada?.[1] as RequestInit).body;
    expect(cuerpo instanceof FormData).toBe(true);
    const formulario = cuerpo as FormData;
    expect(formulario.get('foto')).toBeInstanceOf(File);
    expect((formulario.get('foto') as File).name).toBe('foto.jpg');
    expect(formulario.get('materialId')).toBe('10');
    expect(formulario.get('descripcion')).toBe('Bolsa llena');
    expect(formulario.get('latitud')).toBeNull();
    expect(formulario.get('longitud')).toBeNull();
  });

  it('valida la descripción de más de 500 caracteres', async () => {
    const fetchSimulado = instalarFetch();
    montar();
    await screen.findByRole('option', { name: 'Plástico — 3 puntos/kg' });

    seleccionarFoto(crearArchivo());
    fireEvent.change(screen.getByLabelText('Material'), {
      target: { value: '10' },
    });
    fireEvent.change(screen.getByLabelText('Descripción (opcional)'), {
      target: { value: 'a'.repeat(501) },
    });
    enviarFormulario();

    expect(
      screen.getByText('La descripción no puede superar 500 caracteres.'),
    ).toBeDefined();
    expect(llamadaCrearReporte(fetchSimulado)).toBeUndefined();
  });

  it('solicita el GPS solo tras un clic, permite quitarlo y lo adjunta al envío', async () => {
    const fetchSimulado = instalarFetch();
    const getCurrentPosition = vi.fn((exito: PositionCallback) => {
      exito({
        coords: { latitude: 4.711, longitude: -74.0721 },
      } as GeolocationPosition);
    });
    Object.defineProperty(navigator, 'geolocation', {
      value: { getCurrentPosition },
      configurable: true,
      writable: true,
    });
    const { router } = montar();
    await screen.findByRole('option', { name: 'Plástico — 3 puntos/kg' });

    expect(getCurrentPosition).not.toHaveBeenCalled();
    fireEvent.click(
      screen.getByRole('button', { name: 'Agregar ubicación' }),
    );
    expect(getCurrentPosition).toHaveBeenCalledTimes(1);

    const coordenadas = await screen.findByText(/4,711/);
    expect(coordenadas.textContent).toContain('-74,0721');

    fireEvent.click(screen.getByRole('button', { name: 'Quitar ubicación' }));
    expect(screen.queryByText(/4,711/)).toBeNull();
    expect(
      screen.getByRole('button', { name: 'Agregar ubicación' }),
    ).toBeDefined();

    fireEvent.click(
      screen.getByRole('button', { name: 'Agregar ubicación' }),
    );
    await screen.findByText(/4,711/);

    seleccionarFoto(crearArchivo());
    fireEvent.change(screen.getByLabelText('Material'), {
      target: { value: '10' },
    });
    enviarFormulario();

    await screen.findByRole('heading', { name: 'Mis reportes' });
    expect(router.state.location.pathname).toBe('/reportes');
    const formulario = (llamadaCrearReporte(fetchSimulado)?.[1] as RequestInit)
      .body as FormData;
    expect(formulario.get('latitud')).toBe('4.711');
    expect(formulario.get('longitud')).toBe('-74.0721');
  });

  it('muestra aviso cuando se niega la ubicación y permite enviar sin GPS', async () => {
    const fetchSimulado = instalarFetch();
    const getCurrentPosition = vi.fn(
      (_exito: PositionCallback, fallo: PositionErrorCallback) => {
        fallo({
          code: 1,
          message: 'Permiso denegado',
        } as GeolocationPositionError);
      },
    );
    Object.defineProperty(navigator, 'geolocation', {
      value: { getCurrentPosition },
      configurable: true,
      writable: true,
    });
    montar();
    await screen.findByRole('option', { name: 'Plástico — 3 puntos/kg' });

    fireEvent.click(
      screen.getByRole('button', { name: 'Agregar ubicación' }),
    );
    expect(
      await screen.findByText(
        'No se pudo obtener la ubicación. Puedes enviar el reporte sin ella.',
      ),
    ).toBeDefined();

    seleccionarFoto(crearArchivo());
    fireEvent.change(screen.getByLabelText('Material'), {
      target: { value: '10' },
    });
    enviarFormulario();

    await screen.findByRole('heading', { name: 'Mis reportes' });
    const formulario = (llamadaCrearReporte(fetchSimulado)?.[1] as RequestInit)
      .body as FormData;
    expect(formulario.get('latitud')).toBeNull();
    expect(formulario.get('longitud')).toBeNull();
  });

  it.each([
    [
      400,
      'El material seleccionado no existe o está inactivo.',
      'El material seleccionado no existe o está inactivo.',
    ],
    [
      413,
      'Mensaje alterno del servidor.',
      'La fotografía supera el tamaño máximo permitido.',
    ],
    [429, 'Texto plano del limitador.', MENSAJE_RATE_LIMIT],
  ] as const)(
    'muestra el error %i de la API al enviar el reporte',
    async (estado, mensajeBackend, mensajeEsperado) => {
      instalarFetch({
        alCrear: () => respuestaJson(estado, { error: mensajeBackend }),
      });
      montar();
      await screen.findByRole('option', { name: 'Plástico — 3 puntos/kg' });

      seleccionarFoto(crearArchivo());
      fireEvent.change(screen.getByLabelText('Material'), {
        target: { value: '10' },
      });
      enviarFormulario();

      expect(await screen.findByText(mensajeEsperado)).toBeDefined();
      expect(
        screen.getByRole('heading', { name: 'Nuevo reporte' }),
      ).toBeDefined();
    },
  );
});
