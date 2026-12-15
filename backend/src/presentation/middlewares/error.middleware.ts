import { ErrorRequestHandler } from 'express';
import { DomainError } from '../../domain/errors/DomainError';

/**
 * Traduce errores a respuestas HTTP uniformes.
 * Los DomainError conservan su statusCode; cualquier otro error se registra
 * y se devuelve 500 sin filtrar detalles internos al cliente.
 */
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof DomainError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }

  // TODO: sustituir console.error por un logger estructurado (pino/winston).
  console.error(err);
  res.status(500).json({ error: 'Error interno del servidor.' });
};
