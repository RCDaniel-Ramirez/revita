import { z } from 'zod';
import { uuidSchema } from './comun.schemas';

/** Esquemas de entrada del módulo de reportes (RF08-RF10). */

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
  direccion: z
    .string()
    .trim()
    .max(200, 'La dirección no puede superar 200 caracteres.')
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
  // La fotografía es opcional y llega como archivo multipart; su URL la genera el servidor.
}).refine(
  (dto) => (dto.latitud === undefined) === (dto.longitud === undefined),
  { message: 'Debe indicar latitud y longitud juntas.', path: ['latitud'] },
);

export const listarReportesQuerySchema = z.object({
  estado: z.enum(['PENDIENTE', 'RECOGIDO', 'CANCELADO']).optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
});

export const idReporteParamSchema = z.object({ id: uuidSchema });

export type CrearReporteDto = z.infer<typeof crearReporteSchema>;
export type ListarReportesQueryDto = z.infer<typeof listarReportesQuerySchema>;
