import { Router, RequestHandler } from 'express';
import { PuntosController } from '../controllers/puntos.controller';
import { authenticateJWT, authorizeRoles } from '../middlewares/auth.middleware';
import { asyncHandler } from '../utils/asyncHandler';

/**
 * Rutas de puntos del ciudadano (RF15, RF16).
 * Solo CIUDADANO: el gestor y el admin no tienen saldo que canjear.
 * Se revalida el actor en BD (H-02) porque el canje mueve saldo.
 */
export const crearPuntosRouter = (
  controller: PuntosController,
  revalidarActorActivo: RequestHandler,
): Router => {
  const router = Router();

  router.use(authenticateJWT, authorizeRoles('CIUDADANO'), revalidarActorActivo);

  router.get('/', asyncHandler(controller.historial)); // RF15
  router.post('/canje', asyncHandler(controller.canjear)); // RF16

  return router;
};
