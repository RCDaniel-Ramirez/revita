import { z } from 'zod';

/** Esquemas compartidos por los DTOs de entrada (RNF13). */

export const correoSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, 'El correo es obligatorio.')
  .max(150, 'El correo es demasiado largo.')
  .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'El correo no tiene un formato válido.');

/**
 * bcrypt solo procesa los primeros 72 bytes de la contraseña; si se permiten
 * más, dos contraseñas distintas con el mismo prefijo serían equivalentes.
 * `.max(72)` de Zod cuenta caracteres UTF-16, no bytes: con emojis o acentos
 * un texto de 72 caracteres puede superar 72 bytes, por eso se valida aparte.
 */
export const MENSAJE_PASSWORD_BYTES = 'La contraseña no puede superar 72 bytes.';
export const passwordDentroDeBytes = (valor: string): boolean =>
  Buffer.byteLength(valor, 'utf8') <= 72;

/**
 * Política acordada: mínimo 8 caracteres, al menos una letra y un número.
 * Máximo 72 bytes: bcrypt ignora en silencio lo que exceda ese largo.
 */
export const passwordNuevaSchema = z
  .string()
  .min(8, 'La contraseña debe tener al menos 8 caracteres.')
  .max(72, 'La contraseña no puede superar 72 caracteres.')
  .refine(passwordDentroDeBytes, MENSAJE_PASSWORD_BYTES)
  .regex(/[A-Za-z]/, 'La contraseña debe incluir al menos una letra.')
  .regex(/\d/, 'La contraseña debe incluir al menos un número.');

export const telefonoSchema = z
  .string()
  .trim()
  .regex(/^[0-9+\s-]{7,25}$/, 'El teléfono no tiene un formato válido.');

export const uuidSchema = z
  .string()
  .regex(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    'El identificador no es válido.',
  );
