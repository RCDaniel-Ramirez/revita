import { z } from 'zod';

/** Esquemas de entrada del módulo de recolecciones (RF11, RF13). */

const uuidSchema = z
  .string()
  .regex(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    'El identificador del reporte no es válido.',
  );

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
