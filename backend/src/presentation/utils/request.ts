import { Request } from 'express';
import { DomainError } from '../../domain/errors/DomainError';

/**
 * Devuelve el id del usuario autenticado.
 * authenticateJWT lo garantiza; si falta, es un error de montaje de la ruta.
 */
export const actorIdOrThrow = (req: Request): string => {
  const id = req.user?.sub;
  if (!id) {
    throw new DomainError('Token de acceso requerido.', 401);
  }
  return id;
};
