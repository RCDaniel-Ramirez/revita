import { NextFunction, Request, RequestHandler, Response } from 'express';

type ManejadorAsync = (req: Request, res: Response, next: NextFunction) => Promise<unknown>;

/**
 * Express 4 no captura rechazos de funciones async: sin este wrapper un
 * `throw` dentro de un controlador se convierte en una promesa rechazada sin
 * manejar. Aquí el error se pasa a `next()` y lo resuelve error.middleware.
 */
export const asyncHandler = (fn: ManejadorAsync): RequestHandler => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};
