import { ErrorRequestHandler } from 'express';
import { MulterError } from 'multer';
import { DomainError } from '../../domain/errors/DomainError';

type ErrorConEstado = Error & {
  status?: number;
  statusCode?: number;
  type?: string;
  body?: unknown;
};

const esErrorDeParseoJson = (err: unknown): boolean => {
  if (!(err instanceof SyntaxError)) return false;
  const error = err as ErrorConEstado;
  // body-parser marca así un JSON inválido; `body` confirma que el error
  // proviene de la lectura del cuerpo y no de otro SyntaxError del código.
  return (
    (error.status === 400 || error.statusCode === 400) &&
    (error.type === 'entity.parse.failed' || 'body' in error)
  );
};

const esCuerpoDemasiadoGrande = (err: unknown): boolean =>
  typeof err === 'object' &&
  err !== null &&
  (err as ErrorConEstado).type === 'entity.too.large';

const mensajeMulter = (err: MulterError): string => {
  switch (err.code) {
    case 'LIMIT_FILE_SIZE':
      return 'La fotografía supera el tamaño máximo permitido.';
    case 'LIMIT_UNEXPECTED_FILE':
      return 'Solo se permite una fotografía en el campo "foto".';
    case 'LIMIT_FILE_COUNT':
      return 'Solo se permite una fotografía.';
    case 'LIMIT_FIELD_VALUE':
      return 'Un campo del formulario supera el tamaño permitido.';
    case 'LIMIT_FIELD_COUNT':
      return 'El formulario tiene demasiados campos.';
    case 'LIMIT_PART_COUNT':
      return 'El formulario tiene demasiadas partes.';
    default:
      return 'No se pudo procesar la fotografía.';
  }
};

/**
 * Traduce errores a respuestas HTTP uniformes.
 *  - DomainError conserva su statusCode.
 *  - MulterError: 413 si excede el tamaño y 400 para el resto.
 *  - JSON malformado o cuerpo demasiado grande: 400 / 413, no 500.
 *  - Cualquier otro error se registra y devuelve 500 sin filtrar detalles.
 */
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof DomainError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }

  if (err instanceof MulterError) {
    const status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    res.status(status).json({ error: mensajeMulter(err) });
    return;
  }

  if (esErrorDeParseoJson(err)) {
    res.status(400).json({ error: 'El cuerpo de la petición no es un JSON válido.' });
    return;
  }

  if (esCuerpoDemasiadoGrande(err)) {
    res.status(413).json({ error: 'El cuerpo de la petición es demasiado grande.' });
    return;
  }

  // TODO: sustituir console.error por un logger estructurado (pino/winston).
  console.error(err);
  res.status(500).json({ error: 'Error interno del servidor.' });
};
