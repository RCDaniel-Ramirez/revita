import { Router } from 'express';
import { AdminController } from '../controllers/admin.controller';
import { authenticateJWT, authorizeRoles } from '../middlewares/auth.middleware';
import { asyncHandler } from '../utils/asyncHandler';

/**
 * Rutas de administración (RF05, RF06). Todo el router exige rol ADMIN:
 * el guard se declara una sola vez y aplica a cualquier ruta futura (RF07).
 */
export const crearAdminRouter = (controller: AdminController): Router => {
  const router = Router();

  router.use(authenticateJWT, authorizeRoles('ADMIN'));

  router.post('/usuarios', asyncHandler(controller.crearUsuario)); // RF05
  router.get('/usuarios', asyncHandler(controller.listarUsuarios)); // RF06
  router.patch('/usuarios/:id/rol', asyncHandler(controller.cambiarRol)); // RF06
  router.patch('/usuarios/:id/estado', asyncHandler(controller.cambiarEstado)); // RF06

  return router;
};
