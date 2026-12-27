import { describe, expect, it } from 'vitest';
import {
  formatearFecha,
  formatearKilos,
  formatearKilosFilas,
  formatearKilosNumerico,
  formatearNumero,
  formatearPuntos,
  formatearPuntosConSigno,
  formatearRecolecciones,
} from './formato';

describe('formato es-CO', () => {
  it('formatea números con separador de miles y coma decimal', () => {
    expect(formatearNumero(1234.56)).toBe('1.234,56');
    expect(formatearNumero(0)).toBe('0');
    expect(formatearNumero(Number.NaN)).toBe('—');
  });

  it('formatea kilos con unidad y decimales controlados', () => {
    expect(formatearKilos(1234.56)).toBe('1.234,56 kg');
    expect(formatearKilos(12.4, 1)).toBe('12,4 kg');
    expect(formatearKilos(3, 0)).toBe('3 kg');
  });

  it('formatea filas compactas con una decima minima y hasta dos decimales', () => {
    expect(formatearKilosFilas(456.2)).toBe('456,2 kg');
    expect(formatearKilosFilas(289)).toBe('289,0 kg');
    expect(formatearKilosFilas(120)).toBe('120,0 kg');
    expect(formatearKilosFilas(800.55)).toBe('800,55 kg');
  });

  it('formatea el numero de una fila compacta sin unidad (aria-label)', () => {
    expect(formatearKilosNumerico(456.2)).toBe('456,2');
    expect(formatearKilosNumerico(289)).toBe('289,0');
    expect(formatearKilosNumerico(0)).toBe('0,0');
    expect(formatearKilosNumerico(Number.NaN)).toBe('—');
  });

  it('formatea puntos enteros y con signo', () => {
    expect(formatearPuntos(1500)).toBe('1.500');
    expect(formatearPuntosConSigno(45)).toBe('+45');
    expect(formatearPuntosConSigno(-200)).toBe('−200');
    expect(formatearPuntos(0)).toBe('0');
  });

  it('concuerda el sustantivo de recolecciones', () => {
    expect(formatearRecolecciones(1)).toBe('1 recolección');
    expect(formatearRecolecciones(34)).toBe('34 recolecciones');
    expect(formatearRecolecciones(1200)).toBe('1.200 recolecciones');
  });

  it('formatea fechas ISO a dd/mm/aaaa local', () => {
    const fechaLocal = new Date(2026, 0, 15, 12, 0, 0).toISOString();
    expect(formatearFecha(fechaLocal)).toBe('15/01/2026');
    expect(formatearFecha('no-es-fecha')).toBe('—');
  });
});
