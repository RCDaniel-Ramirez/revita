import { describe, expect, it } from 'vitest';
import {
  actualizarPerfilSchema,
  loginSchema,
  registroSchema,
} from '../../../src/presentation/dtos/auth.schemas';

const EMOJI = '😀'; // 4 bytes UTF-8, 2 unidades UTF-16

describe('Validación de contraseñas por bytes (bcrypt <= 72 bytes)', () => {
  it('acepta una contraseña de hasta 72 bytes con caracteres multibyte', () => {
    // 'a1' (2 bytes) + 17 emojis (68 bytes) = 70 bytes.
    const password = `a1${EMOJI.repeat(17)}`;
    expect(Buffer.byteLength(password, 'utf8')).toBe(70);
    expect(
      registroSchema.safeParse({
        nombre: 'Ana Gómez',
        correo: 'ana@correo.com',
        telefono: '3001234567',
        password,
        barrioId: 1,
        aceptaDatos: true,
      }).success,
    ).toBe(true);
  });

  it('rechaza una contraseña nueva que supera 72 bytes aunque tenga menos de 72 caracteres', () => {
    // 'a1' + 18 emojis = 74 bytes; longitud UTF-16 = 38.
    const password = `a1${EMOJI.repeat(18)}`;
    const resultado = registroSchema.safeParse({
      nombre: 'Ana Gómez',
      correo: 'ana@correo.com',
      telefono: '3001234567',
      password,
      barrioId: 1,
      aceptaDatos: true,
    });

    expect(resultado.success).toBe(false);
    if (!resultado.success) {
      expect(resultado.error.issues.map((issue) => issue.message)).toContain(
        'La contraseña no puede superar 72 bytes.',
      );
    }
  });

  it('rechaza login con una contraseña de más de 72 bytes', () => {
    const password = EMOJI.repeat(19); // 76 bytes
    const resultado = loginSchema.safeParse({ correo: 'ana@correo.com', password });

    expect(resultado.success).toBe(false);
    if (!resultado.success) {
      expect(resultado.error.issues[0]?.message).toBe(
        'La contraseña no puede superar 72 bytes.',
      );
    }
  });

  it('rechaza passwordActual de más de 72 bytes en PATCH /auth/me', () => {
    const resultado = actualizarPerfilSchema.safeParse({
      passwordActual: EMOJI.repeat(19),
      passwordNueva: 'NuevaClave123',
    });

    expect(resultado.success).toBe(false);
    if (!resultado.success) {
      expect(resultado.error.issues.map((issue) => issue.message)).toContain(
        'La contraseña no puede superar 72 bytes.',
      );
    }
  });
});
