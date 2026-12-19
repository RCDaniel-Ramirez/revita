import { z } from 'zod';

/** Esquemas de entrada del módulo de puntos (RF15, RF16). */

export const canjearRecompensaSchema = z.strictObject({
  recompensaId: z.coerce
    .number({ error: 'Debe indicar una recompensa válida.' })
    .int('Debe indicar una recompensa válida.')
    .positive('Debe indicar una recompensa válida.'),
});

export const historialPuntosQuerySchema = z.object({
  tipo: z
    .enum(['GANADO', 'CANJEADO'], {
      error: 'El tipo de movimiento debe ser GANADO o CANJEADO.',
    })
    .optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
});

export type CanjearRecompensaDto = z.infer<typeof canjearRecompensaSchema>;
export type HistorialPuntosQueryDto = z.infer<typeof historialPuntosQuerySchema>;
