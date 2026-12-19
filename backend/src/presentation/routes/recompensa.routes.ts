import { Router } from 'express';
import { RecompensaController } from '../controllers/recompensa.controller';
import { authenticateJWT } from '../middlewares/auth.middleware';
import { asyncHandler } from '../utils/asyncHandler';

/**
 * Catálogo de recompensas para el ciudadano (RF16).
 * Requiere sesión (el canje sí exige rol CIUDADANO), pero no un rol concreto:
 * el admin también puede consultar el catálogo activo desde esta ruta.
 */
export const crearRecompensaRouter = (controller: RecompensaController): Router => {
  const router = Router();

  router.use(authenticateJWT);
  router.get('/', asyncHandler(controller.listarActivas));

  return router;
};
