import { z } from 'zod';
import {
  correoSchema,
  passwordNuevaSchema,
  telefonoSchema,
} from './comun.schemas';

/**
 * Esquemas de entrada del módulo de autenticación (RNF13).
 * Se validan antes de llegar al caso de uso; los mensajes son aptos para el usuario.
 */

export const registroSchema = z.strictObject({
  nombre: z
    .string()
    .trim()
    .min(2, 'El nombre debe tener al menos 2 caracteres.')
    .max(120, 'El nombre no puede superar 120 caracteres.'),
  correo: correoSchema,
  telefono: telefonoSchema,
  password: passwordNuevaSchema,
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
  correo: correoSchema,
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
