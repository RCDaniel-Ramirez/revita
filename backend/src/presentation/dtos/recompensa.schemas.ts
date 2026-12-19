import { z } from 'zod';

/** Esquemas de entrada del módulo de recompensas (RF16, RF17). */

const idRecompensa = z.coerce
  .number({ error: 'El identificador de la recompensa no es válido.' })
  .int('El identificador de la recompensa no es válido.')
  .positive('El identificador de la recompensa no es válido.');

export const idRecompensaParamSchema = z.object({ id: idRecompensa });

export const crearRecompensaSchema = z.strictObject({
  nombre: z
    .string({ error: 'El nombre de la recompensa es obligatorio.' })
    .trim()
    .min(1, 'El nombre de la recompensa es obligatorio.')
    .max(120, 'El nombre de la recompensa no puede superar 120 caracteres.'),
  descripcion: z
    .string()
    .trim()
    .max(500, 'La descripción no puede superar 500 caracteres.')
    .nullable()
    .optional(),
  costoPuntos: z.coerce
    .number({ error: 'El costo en puntos debe ser un entero positivo válido.' })
    .int('El costo en puntos debe ser un entero positivo válido.')
    .positive('El costo en puntos debe ser un entero positivo válido.')
    .max(1_000_000, 'El costo en puntos debe ser un entero positivo válido.'),
});

export const actualizarRecompensaSchema = z
  .strictObject({
    nombre: z
      .string({ error: 'El nombre de la recompensa es obligatorio.' })
      .trim()
      .min(1, 'El nombre de la recompensa es obligatorio.')
      .max(120, 'El nombre de la recompensa no puede superar 120 caracteres.')
      .optional(),
    descripcion: z
      .string()
      .trim()
      .max(500, 'La descripción no puede superar 500 caracteres.')
      .nullable()
      .optional(),
    costoPuntos: z.coerce
      .number({ error: 'El costo en puntos debe ser un entero positivo válido.' })
      .int('El costo en puntos debe ser un entero positivo válido.')
      .positive('El costo en puntos debe ser un entero positivo válido.')
      .max(1_000_000, 'El costo en puntos debe ser un entero positivo válido.')
      .optional(),
  })
  .refine(
    (obj) => Object.keys(obj).length > 0,
    'Debe indicar al menos un campo para actualizar la recompensa.',
  );

export const cambiarEstadoRecompensaSchema = z.strictObject({
  activo: z.boolean({ error: 'Debe indicar si la recompensa está activa.' }),
});

export const listarRecompensasQuerySchema = z.object({
  activo: z
    .enum(['true', 'false'], { error: 'El filtro activo debe ser true o false.' })
    .transform((valor) => valor === 'true')
    .optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
});

export type CrearRecompensaDto = z.infer<typeof crearRecompensaSchema>;
export type ActualizarRecompensaDto = z.infer<typeof actualizarRecompensaSchema>;
export type ListarRecompensasQueryDto = z.infer<typeof listarRecompensasQuerySchema>;
