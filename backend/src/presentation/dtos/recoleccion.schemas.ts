import { z } from 'zod';
import { uuidSchema } from './comun.schemas';

/** Esquemas de entrada del módulo de recolecciones (RF11, RF13). */

export const registrarRecoleccionSchema = z.strictObject({
  reporteId: uuidSchema,
  pesoKg: z.coerce
    .number({ error: 'El peso registrado debe ser un valor positivo válido.' })
    .positive('El peso registrado debe ser un valor positivo válido.')
    .max(10000, 'El peso registrado debe ser un valor positivo válido.')
    .refine(
      (valor) => Math.abs(Math.round(valor * 100) - valor * 100) <= 1e-6,
      'El peso admite como máximo dos decimales.',
    ),
});

export const listarPendientesQuerySchema = z.object({
  barrioId: z.coerce
    .number({ error: 'El barrio no es válido.' })
    .int('El barrio no es válido.')
    .positive('El barrio no es válido.')
    .optional(),
  materialId: z.coerce
    .number({ error: 'El material no es válido.' })
    .int('El material no es válido.')
    .positive('El material no es válido.')
    .optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
});

export type RegistrarRecoleccionDto = z.infer<typeof registrarRecoleccionSchema>;
export type ListarPendientesQueryDto = z.infer<typeof listarPendientesQuerySchema>;
