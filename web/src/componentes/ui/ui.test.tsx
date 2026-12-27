import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Aviso } from './Aviso';
import { Boton } from './Boton';
import { Campo, CampoArea } from './Campo';
import { Confirmacion } from './Confirmacion';
import { EstadoCarga } from './EstadoCarga';
import { EstadoError } from './EstadoError';
import { EstadoVacio } from './EstadoVacio';
import { EtiquetaEstado } from './EtiquetaEstado';
import { Icono, NOMBRES_ICONOS } from './iconos';
import { Paginacion } from './Paginacion';
import { Selector } from './Selector';

afterEach(() => {
  cleanup();
});

describe('Icono', () => {
  it('expone los 25 iconos propios con trazo 1.5 y decorativo por defecto', () => {
    expect(NOMBRES_ICONOS).toHaveLength(25);
    const { container } = render(<Icono nombre="hoja" />);
    const svg = container.querySelector('svg');
    expect(svg?.getAttribute('aria-hidden')).toBe('true');
    expect(svg?.getAttribute('viewBox')).toBe('0 0 24 24');
    expect(svg?.getAttribute('stroke-width')).toBe('1.5');
  });

  it('se anuncia con role img y title cuando recibe titulo', () => {
    render(<Icono nombre="reciclar" titulo="Reciclaje" />);
    const imagen = screen.getByRole('img', { name: 'Reciclaje' });
    expect(imagen.querySelector('title')?.textContent).toBe('Reciclaje');
    expect(imagen.getAttribute('aria-hidden')).toBeNull();
  });
});

describe('Boton', () => {
  it('muestra estado de carga, conserva aria-busy y bloquea el clic', () => {
    const alPulsar = vi.fn();
    render(
      <Boton cargando textoCargando="Guardando…" onClick={alPulsar}>
        Guardar
      </Boton>,
    );
    const boton = screen.getByRole('button', { name: 'Guardando…' });
    expect(boton.hasAttribute('disabled')).toBe(true);
    expect(boton.getAttribute('aria-busy')).toBe('true');
    fireEvent.click(boton);
    expect(alPulsar).not.toHaveBeenCalled();
  });
});

describe('Campo', () => {
  it('asocia etiqueta, ayuda y error con aria-invalid/aria-describedby', () => {
    render(
      <Campo
        etiqueta="Correo"
        tipo="correo"
        ayuda="Usa tu correo personal."
        error="El correo no es válido."
      />,
    );
    const campo = screen.getByLabelText('Correo');
    expect(campo.getAttribute('type')).toBe('email');
    expect(campo.getAttribute('aria-invalid')).toBe('true');
    const descritos = campo.getAttribute('aria-describedby')?.split(' ') ?? [];
    expect(descritos).toHaveLength(2);
    expect(screen.getByText('Usa tu correo personal.')).toBeDefined();
    expect(screen.getByText('El correo no es válido.')).toBeDefined();
  });

  it('alterna la visibilidad de la contraseña con el botón de ojo', () => {
    render(<Campo etiqueta="Contraseña" tipo="contrasena" />);
    const campo = screen.getByLabelText('Contraseña');
    expect(campo.getAttribute('type')).toBe('password');

    fireEvent.click(screen.getByRole('button', { name: 'Mostrar contraseña' }));
    expect(campo.getAttribute('type')).toBe('text');

    fireEvent.click(screen.getByRole('button', { name: 'Ocultar contraseña' }));
    expect(campo.getAttribute('type')).toBe('password');
  });

  it('el área de texto también asocia etiqueta y error', () => {
    render(
      <CampoArea
        etiqueta="Descripción"
        ayuda="Máximo 500 caracteres."
        error="La descripción es demasiado larga."
      />,
    );
    const area = screen.getByLabelText('Descripción');
    expect(area.tagName).toBe('TEXTAREA');
    expect(area.getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByText('La descripción es demasiado larga.')).toBeDefined();
  });
});

describe('Selector', () => {
  it('usa un select nativo con opción por defecto y error descrito', () => {
    render(
      <Selector
        etiqueta="Material"
        error="Debe indicar un material válido."
        opciones={[
          { valor: '1', etiqueta: 'Plástico — 3 puntos/kg' },
          { valor: '2', etiqueta: 'Vidrio — 2 puntos/kg' },
        ]}
      />,
    );
    const selector = screen.getByLabelText('Material');
    expect(selector.tagName).toBe('SELECT');
    expect((selector as HTMLSelectElement).value).toBe('');
    fireEvent.change(selector, { target: { value: '2' } });
    expect((selector as HTMLSelectElement).value).toBe('2');
    expect(selector.getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByText('Debe indicar un material válido.')).toBeDefined();
  });

  it('muestra el texto de carga y se deshabilita mientras carga', () => {
    render(
      <Selector
        etiqueta="Barrio"
        cargando
        textoCargando="Cargando barrios…"
        opciones={[]}
      />,
    );
    const selector = screen.getByLabelText('Barrio') as HTMLSelectElement;
    expect(selector.disabled).toBe(true);
    expect(selector.textContent).toContain('Cargando barrios…');
  });
});

describe('Aviso', () => {
  it('anuncia info como status y error como alert con reintento', () => {
    const alReintentar = vi.fn();
    const { rerender } = render(
      <Aviso variante="info">El barrio se toma de tu perfil.</Aviso>,
    );
    expect(screen.getByRole('status').textContent).toContain(
      'El barrio se toma de tu perfil.',
    );

    rerender(
      <Aviso variante="error" titulo="Error" alReintentar={alReintentar}>
        No hay conexión.
      </Aviso>,
    );
    const alerta = screen.getByRole('alert');
    expect(alerta.textContent).toContain('Error');
    expect(alerta.textContent).toContain('No hay conexión.');
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(alReintentar).toHaveBeenCalledTimes(1);
  });
});

describe('EtiquetaEstado', () => {
  it('siempre muestra el texto del estado además del color', () => {
    const { rerender } = render(<EtiquetaEstado estado="PENDIENTE" />);
    expect(screen.getByText('PENDIENTE')).toBeDefined();

    rerender(<EtiquetaEstado estado="RECOGIDO" />);
    expect(screen.getByText('RECOGIDO')).toBeDefined();

    rerender(<EtiquetaEstado estado="CANCELADO" />);
    expect(screen.getByText('CANCELADO')).toBeDefined();
  });
});

describe('Estados de carga, vacío y error', () => {
  it('EstadoCarga marca aria-busy y anuncia Cargando…', () => {
    render(<EstadoCarga forma="tablero" />);
    const estado = screen.getByRole('status');
    expect(estado.getAttribute('aria-busy')).toBe('true');
    expect(screen.getByText('Cargando…')).toBeDefined();
  });

  it('EstadoVacio muestra título concreto, explicación y acción', () => {
    render(
      <EstadoVacio
        titulo="Aún no tienes reportes"
        descripcion="Publica tu primer reporte y suma puntos."
        accion={<button type="button">Crear reporte</button>}
      />,
    );
    expect(screen.getByText('Aún no tienes reportes')).toBeDefined();
    expect(
      screen.getByText('Publica tu primer reporte y suma puntos.'),
    ).toBeDefined();
    expect(
      screen.getByRole('button', { name: 'Crear reporte' }),
    ).toBeDefined();
  });

  it('EstadoError muestra el mensaje exacto y reintenta', () => {
    const alReintentar = vi.fn();
    render(
      <EstadoError
        mensaje="No se pudo conectar con el servidor."
        alReintentar={alReintentar}
      />,
    );
    const alerta = screen.getByRole('alert');
    expect(alerta.textContent).toContain('No se pudieron cargar los datos');
    expect(alerta.textContent).toContain('No se pudo conectar con el servidor.');
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(alReintentar).toHaveBeenCalledTimes(1);
  });
});

describe('Paginacion', () => {
  it('deshabilita los extremos y avanza con Siguiente', () => {
    const alCambiar = vi.fn();
    render(
      <Paginacion pagina={1} totalPaginas={3} alCambiar={alCambiar} />,
    );
    expect(screen.getByText('Página 1 de 3')).toBeDefined();
    const anterior = screen.getByRole('button', { name: 'Anterior' });
    expect(anterior.hasAttribute('disabled')).toBe(true);
    expect(screen.queryByRole('button', { name: 'Página 2' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    expect(alCambiar).toHaveBeenCalledWith(2);
  });

  it('muestra botones numéricos cuando hay más de 5 páginas', () => {
    const alCambiar = vi.fn();
    render(
      <Paginacion pagina={6} totalPaginas={10} alCambiar={alCambiar} />,
    );
    const actual = screen.getByRole('button', { name: 'Página 6' });
    expect(actual.getAttribute('aria-current')).toBe('page');

    fireEvent.click(screen.getByRole('button', { name: 'Página 7' }));
    expect(alCambiar).toHaveBeenCalledWith(7);
  });

  it('deshabilita Siguiente en la última página', () => {
    render(
      <Paginacion pagina={10} totalPaginas={10} alCambiar={vi.fn()} />,
    );
    const siguiente = screen.getByRole('button', { name: 'Siguiente' });
    expect(siguiente.hasAttribute('disabled')).toBe(true);
    expect(screen.getByText('Página 10 de 10')).toBeDefined();
  });
});

describe('Confirmacion', () => {
  it('enfoca Cancelar, atrapa el foco, confirma y cierra con Escape', () => {
    const alCerrar = vi.fn();
    const alConfirmar = vi.fn();
    render(
      <Confirmacion
        abierto
        titulo="¿Cancelar este reporte?"
        mensaje="Esta acción no se puede deshacer."
        textoConfirmar="Cancelar reporte"
        variante="peligro"
        alConfirmar={alConfirmar}
        alCerrar={alCerrar}
      />,
    );

    const dialogo = screen.getByRole('dialog', {
      name: '¿Cancelar este reporte?',
    });
    expect(dialogo.getAttribute('aria-modal')).toBe('true');

    const cancelar = screen.getByRole('button', { name: 'Cancelar' });
    const confirmar = screen.getByRole('button', { name: 'Cancelar reporte' });
    expect(document.activeElement).toBe(cancelar);

    // Trampa de foco: desde el último vuelve al primero.
    confirmar.focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(document.activeElement).toBe(cancelar);

    fireEvent.click(confirmar);
    expect(alConfirmar).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(alCerrar).toHaveBeenCalledTimes(1);
  });

  it('devuelve el foco al disparador al cerrarse', () => {
    const disparador = document.createElement('button');
    document.body.appendChild(disparador);
    disparador.focus();

    const { rerender } = render(
      <Confirmacion
        abierto
        titulo="¿Canjear recompensa?"
        mensaje="Se descontarán 200 puntos de tu saldo."
        alConfirmar={vi.fn()}
        alCerrar={vi.fn()}
      />,
    );
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: 'Cancelar' }),
    );

    rerender(
      <Confirmacion
        abierto={false}
        titulo="¿Canjear recompensa?"
        mensaje="Se descontarán 200 puntos de tu saldo."
        alConfirmar={vi.fn()}
        alCerrar={vi.fn()}
      />,
    );
    expect(document.activeElement).toBe(disparador);
    disparador.remove();
  });
});
