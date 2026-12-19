import { Router } from 'express';
import { TableroController } from '../controllers/tablero.controller';
import { asyncHandler } from '../utils/asyncHandler';

/**
 * Rutas del tablero público (RF18).
 *
 * Sin authenticateJWT a propósito: el visitante (rol Visitante de la
 * especificación) ve los kilos reciclados sin iniciar sesión. Solo es lectura.
 */
export const crearTableroRouter = (controller: TableroController): Router => {
  const router = Router();

  router.get('/publico', asyncHandler(controller.obtenerPublico)); // RF18

  return router;
};
