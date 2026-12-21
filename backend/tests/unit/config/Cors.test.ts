import { describe, expect, it } from 'vitest';
import { parsearOrigenesPermitidos } from '../../../src/infrastructure/config/cors';

describe('parsearOrigenesPermitidos (H-04)', () => {
  it('separa por coma, elimina espacios y descarta entradas vacías', () => {
    expect(
      parsearOrigenesPermitidos(' http://localhost:5173 , https://app.revita.co ,, '),
    ).toEqual(['http://localhost:5173', 'https://app.revita.co']);
  });

  it('usa el origen local por defecto si no se configura', () => {
    expect(parsearOrigenesPermitidos(undefined)).toEqual(['http://localhost:5173']);
  });

  it('usa el origen local por defecto si el valor queda vacío', () => {
    expect(parsearOrigenesPermitidos(' , ')).toEqual(['http://localhost:5173']);
  });
});
