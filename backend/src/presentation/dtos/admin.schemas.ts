import { z } from 'zod';
import {
  correoSchema,
  passwordNuevaSchema,
  telefonoSchema,
  uuidSchema,
} from './comun.schemas';

/** Esquemas de entrada del módulo de administración (RF05, RF06, RF19). */

export const crearUsuarioInternoSchema = z.strictObject({
  nombre: z
    .string()
    .trim()
    .min(2, 'El nombre debe tener al menos 2 caracteres.')
    .max(120, 'El nombre no puede superar 120 caracteres.'),
  correo: correoSchema,
  telefono: telefonoSchema,
  password: passwordNuevaSchema,
  rol: z.enum(['GESTOR', 'ADMIN'], {
    error: 'El rol debe ser GESTOR o ADMIN.',
  }),
  barrioId: z.coerce
    .number()
    .int('El barrio debe ser un identificador válido.')
    .positive('El barrio debe ser un identificador válido.')
    .optional()
    .nullable(),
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
});

export const cambiarRolSchema = z.strictObject({
  rol: z.enum(['CIUDADANO', 'GESTOR', 'ADMIN'], {
    error: 'El rol debe ser CIUDADANO, GESTOR o ADMIN.',
  }),
});

export const cambiarEstadoSchema = z.strictObject({
  activo: z.boolean({ error: 'Debe indicar el estado (activo: true o false).' }),
});

export const listarUsuariosQuerySchema = z.object({
  rol: z.enum(['CIUDADANO', 'GESTOR', 'ADMIN']).optional(),
  activo: z.enum(['true', 'false']).optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
});

export const idParamSchema = z.object({ id: uuidSchema });

export type CrearUsuarioInternoDto = z.infer<typeof crearUsuarioInternoSchema>;
export type CambiarRolDto = z.infer<typeof cambiarRolSchema>;
export type CambiarEstadoDto = z.infer<typeof cambiarEstadoSchema>;
export type ListarUsuariosQueryDto = z.infer<typeof listarUsuariosQuerySchema>;
