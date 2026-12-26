import { describe, expect, it } from 'vitest';
import { crearReporteSchema } from '../../../src/presentation/dtos/reporte.schemas';

describe('crearReporteSchema (RF08, H-08)', () => {
  it('acepta coordenadas completas', () => {
    const resultado = crearReporteSchema.safeParse({
      materialId: '1',
      latitud: '4.651234',
      longitud: '-74.051234',
    });

    expect(resultado.success).toBe(true);
    if (resultado.success) {
      expect(resultado.data).toMatchObject({
        materialId: 1,
        latitud: 4.651234,
        longitud: -74.051234,
      });
    }
  });

  it('acepta un reporte sin coordenadas', () => {
    const resultado = crearReporteSchema.safeParse({ materialId: '2' });
    expect(resultado.success).toBe(true);
  });

  it('rechaza latitud sin longitud antes de tocar la imagen', () => {
    const resultado = crearReporteSchema.safeParse({
      materialId: '1',
      latitud: '4.6',
    });

    expect(resultado.success).toBe(false);
    if (!resultado.success) {
      expect(resultado.error.issues[0]?.message).toBe(
        'Debe indicar latitud y longitud juntas.',
      );
    }
  });

  it('rechaza longitud sin latitud', () => {
    const resultado = crearReporteSchema.safeParse({
      materialId: '1',
      longitud: '-74.05',
    });
    expect(resultado.success).toBe(false);
  });

  it('rechaza campos no permitidos como fotoUrl enviada por el cliente', () => {
    const resultado = crearReporteSchema.safeParse({
      materialId: '1',
      fotoUrl: '/uploads/00000000-0000-4000-8000-000000000000.png',
    });
    expect(resultado.success).toBe(false);
  });

  it('acepta direccion manual y recorta espacios', () => {
    const resultado = crearReporteSchema.safeParse({
      materialId: '1',
      direccion: '  Calle 10 #5-20  ',
    });

    expect(resultado.success).toBe(true);
    if (resultado.success) {
      expect(resultado.data.direccion).toBe('Calle 10 #5-20');
    }
  });

  it('rechaza una direccion de más de 200 caracteres', () => {
    const resultado = crearReporteSchema.safeParse({
      materialId: '1',
      direccion: 'x'.repeat(201),
    });

    expect(resultado.success).toBe(false);
    if (!resultado.success) {
      expect(resultado.error.issues.map((issue) => issue.message)).toContain(
        'La dirección no puede superar 200 caracteres.',
      );
    }
  });
});
