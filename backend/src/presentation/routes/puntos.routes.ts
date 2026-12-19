import { Router } from 'express';
import { PuntosController } from '../controllers/puntos.controller';
import { authenticateJWT, authorizeRoles } from '../middlewares/auth.middleware';
import { asyncHandler } from '../utils/asyncHandler';

/**
 * Rutas de puntos del ciudadano (RF15, RF16).
 * Solo CIUDADANO: el gestor y el admin no tienen saldo que canjear.
 */
export const crearPuntosRouter = (controller: PuntosController): Router => {
  const router = Router();

  router.use(authenticateJWT, authorizeRoles('CIUDADANO'));

  router.get('/', asyncHandler(controller.historial)); // RF15
  router.post('/canje', asyncHandler(controller.canjear)); // RF16

  return router;
};
