import { z } from 'zod';
import { DomainError } from '../../domain/errors/DomainError';

/**
 * Valida con Zod y convierte el primer error en DomainError 400 (RNF13).
 * Centralizado aquí para no duplicarlo en cada controlador (H-09).
 */
export const parseOrThrow = <T>(schema: z.ZodType<T>, input: unknown): T => {
  const resultado = schema.safeParse(input);
  if (!resultado.success) {
    throw new DomainError(
      resultado.error.issues[0]?.message ?? 'Datos de entrada inválidos.',
      400,
    );
  }
  return resultado.data;
};
