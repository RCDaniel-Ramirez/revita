import { describe, expect, it } from 'vitest';
import { parsearTrustProxy } from '../../../src/infrastructure/config/trustProxy';

describe('parsearTrustProxy', () => {
  it('devuelve false si no se configura o se desactiva', () => {
    expect(parsearTrustProxy(undefined)).toBe(false);
    expect(parsearTrustProxy('')).toBe(false);
    expect(parsearTrustProxy('0')).toBe(false);
    expect(parsearTrustProxy('false')).toBe(false);
    expect(parsearTrustProxy(' FALSE ')).toBe(false);
  });

  it('interpreta true como un salto de proxy', () => {
    expect(parsearTrustProxy('true')).toBe(1);
    expect(parsearTrustProxy('True')).toBe(1);
  });

  it('interpreta enteros positivos como número de saltos', () => {
    expect(parsearTrustProxy('2')).toBe(2);
    expect(parsearTrustProxy(' 3 ')).toBe(3);
  });

  it('pasa tal cual valores de Express como loopback o listas de IPs', () => {
    expect(parsearTrustProxy('loopback')).toBe('loopback');
    expect(parsearTrustProxy('10.0.0.0/8, 192.168.0.0/16')).toBe(
      '10.0.0.0/8, 192.168.0.0/16',
    );
  });
});
