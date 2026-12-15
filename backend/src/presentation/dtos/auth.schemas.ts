import { z } from 'zod';

/**
 * Esquemas de entrada (RNF13: validación de todas las entradas).
 * Se validan antes de llegar al caso de uso; los mensajes son aptos para mostrar al usuario.
 */

const correo = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, 'El correo es obligatorio.')
  .max(150, 'El correo es demasiado largo.')
  .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'El correo no tiene un formato válido.');

// Política acordada: mínimo 8 caracteres, al menos una letra y un número.
// Máximo 72 bytes: bcrypt ignora en silencio lo que exceda ese largo.
const passwordNueva = z
  .string()
  .min(8, 'La contraseña debe tener al menos 8 caracteres.')
  .max(72, 'La contraseña no puede superar 72 caracteres.')
  .regex(/[A-Za-z]/, 'La contraseña debe incluir al menos una letra.')
  .regex(/\d/, 'La contraseña debe incluir al menos un número.');

export const registroSchema = z.strictObject({
  nombre: z
    .string()
    .trim()
    .min(2, 'El nombre debe tener al menos 2 caracteres.')
    .max(120, 'El nombre no puede superar 120 caracteres.'),
  correo,
  telefono: z
    .string()
    .trim()
    .regex(/^[0-9+\s-]{7,25}$/, 'El teléfono no tiene un formato válido.'),
  password: passwordNueva,
  barrioId: z.coerce
    .number({ error: 'El barrio es obligatorio.' })
    .int('El barrio debe ser un identificador válido.')
    .positive('El barrio debe ser un identificador válido.'),
  aceptaDatos: z
    .boolean({ error: 'Debe indicar si acepta el tratamiento de datos.' })
    .refine((valor) => valor === true, {
      message: 'Debe aceptar el tratamiento de datos personales para registrarse.',
    }),
});

export const loginSchema = z.strictObject({
  correo,
  password: z.string().min(1, 'La contraseña es obligatoria.').max(72),
});

export const refreshSchema = z.strictObject({
  refreshToken: z
    .string()
    .trim()
    .min(20, 'El token de actualización no es válido.')
    .max(512, 'El token de actualización no es válido.'),
});

export const logoutSchema = refreshSchema;

export type RegistroDto = z.infer<typeof registroSchema>;
export type LoginDto = z.infer<typeof loginSchema>;
export type RefreshDto = z.infer<typeof refreshSchema>;
export type LogoutDto = z.infer<typeof logoutSchema>;
