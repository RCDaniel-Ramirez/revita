import { z } from 'zod';
import {
  correoSchema,
  MENSAJE_PASSWORD_BYTES,
  passwordDentroDeBytes,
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
  ciudad: z
    .string()
    .trim()
    .max(120, 'La ciudad no puede superar 120 caracteres.')
    .optional(),
  direccion: z
    .string()
    .trim()
    .max(200, 'La dirección no puede superar 200 caracteres.')
    .optional(),
  aceptaDatos: z
    .boolean({ error: 'Debe indicar si acepta el tratamiento de datos.' })
    .refine((valor) => valor === true, {
      message: 'Debe aceptar el tratamiento de datos personales para registrarse.',
    }),
});

export const loginSchema = z.strictObject({
  correo: correoSchema,
  password: z
    .string()
    .min(1, 'La contraseña es obligatoria.')
    .max(72, 'La contraseña no es válida.')
    .refine(passwordDentroDeBytes, MENSAJE_PASSWORD_BYTES),
});

export const refreshSchema = z.strictObject({
  refreshToken: z
    .string()
    .trim()
    .min(20, 'El token de actualización no es válido.')
    .max(512, 'El token de actualización no es válido.'),
});

export const logoutSchema = refreshSchema;

export const actualizarPerfilSchema = z
  .strictObject({
    nombre: z
      .string()
      .trim()
      .min(2, 'El nombre debe tener al menos 2 caracteres.')
      .max(120, 'El nombre no puede superar 120 caracteres.')
      .optional(),
    telefono: telefonoSchema.optional(),
    barrioId: z.coerce
      .number({ error: 'El barrio debe ser un identificador válido.' })
      .int('El barrio debe ser un identificador válido.')
      .positive('El barrio debe ser un identificador válido.')
      .optional(),
    ciudad: z
      .string()
      .trim()
      .max(120, 'La ciudad no puede superar 120 caracteres.')
      .optional(),
    direccion: z
      .string()
      .trim()
      .max(200, 'La dirección no puede superar 200 caracteres.')
      .optional(),
    passwordActual: z
      .string()
      .min(1, 'La contraseña actual es obligatoria.')
      .max(72, 'La contraseña actual no es válida.')
      .refine(passwordDentroDeBytes, MENSAJE_PASSWORD_BYTES)
      .optional(),
    passwordNueva: passwordNuevaSchema.optional(),
  })
  .refine(
    (obj) => !(obj.passwordNueva !== undefined && obj.passwordActual === undefined),
    'Debe indicar la contraseña actual para cambiarla.',
  )
  .refine(
    (obj) => !(obj.passwordActual !== undefined && obj.passwordNueva === undefined),
    'Debe indicar la nueva contraseña.',
  )
  .refine(
    (obj) =>
      obj.nombre !== undefined ||
      obj.telefono !== undefined ||
      obj.barrioId !== undefined ||
      obj.ciudad !== undefined ||
      obj.direccion !== undefined ||
      obj.passwordNueva !== undefined,
    'Debe indicar al menos un campo para actualizar el perfil.',
  );

export type RegistroDto = z.infer<typeof registroSchema>;
export type LoginDto = z.infer<typeof loginSchema>;
export type RefreshDto = z.infer<typeof refreshSchema>;
export type LogoutDto = z.infer<typeof logoutSchema>;
export type ActualizarPerfilDto = z.infer<typeof actualizarPerfilSchema>;
