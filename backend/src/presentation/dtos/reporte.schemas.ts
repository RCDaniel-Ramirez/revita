import { z } from 'zod';

/** Esquemas de entrada del módulo de reportes (RF08-RF10). */

const UUID_PATRON = /^\/uploads\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png)$/i;

export const crearReporteSchema = z.strictObject({
  materialId: z.coerce
    .number({ error: 'Debe indicar un material válido.' })
    .int('Debe indicar un material válido.')
    .positive('Debe indicar un material válido.'),
  descripcion: z
    .string()
    .trim()
    .max(500, 'La descripción no puede superar 500 caracteres.')
    .optional(),
  latitud: z.coerce
    .number({ error: 'La latitud no es válida.' })
    .min(-90, 'La latitud debe estar entre -90 y 90.')
    .max(90, 'La latitud debe estar entre -90 y 90.')
    .optional(),
  longitud: z.coerce
    .number({ error: 'La longitud no es válida.' })
    .min(-180, 'La longitud debe estar entre -180 y 180.')
    .max(180, 'La longitud debe estar entre -180 y 180.')
    .optional(),
  // La URL la genera el middleware de subida; el cliente no puede inventarla.
  fotoUrl: z
    .string()
    .regex(UUID_PATRON, 'La fotografía no es válida.')
    .max(255, 'La fotografía no es válida.'),
});

export const listarReportesQuerySchema = z.object({
  estado: z.enum(['PENDIENTE', 'RECOGIDO', 'CANCELADO']).optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
});

export const idReporteParamSchema = z.object({
  id: z
    .string()
    .regex(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
      'El identificador del reporte no es válido.',
    ),
});

export type CrearReporteDto = z.infer<typeof crearReporteSchema>;
export type ListarReportesQueryDto = z.infer<typeof listarReportesQuerySchema>;
