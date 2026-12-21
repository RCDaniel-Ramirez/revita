import { Router, RequestHandler } from 'express';
import { RecoleccionController } from '../controllers/recoleccion.controller';
import { authenticateJWT, authorizeRoles } from '../middlewares/auth.middleware';
import { asyncHandler } from '../utils/asyncHandler';

/**
 * Rutas de recolección del gestor (RF11, RF13, RF14).
 * Todo el router exige autenticación y rol GESTOR (RF07): registrar una
 * recolección acredita puntos, así que no se abre a otros roles.
 * Además se revalida en BD que el gestor siga activo y conserve el rol (H-02).
 */
export const crearRecoleccionRouter = (
  controller: RecoleccionController,
  revalidarActorActivo: RequestHandler,
): Router => {
  const router = Router();

  router.use(authenticateJWT, authorizeRoles('GESTOR'), revalidarActorActivo);

  router.get('/pendientes', asyncHandler(controller.listarPendientes)); // RF11
  router.post('/', asyncHandler(controller.registrar)); // RF13, RF14

  return router;
};
