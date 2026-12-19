import { Router } from 'express';
import { AdminController } from '../controllers/admin.controller';
import { RecompensaController } from '../controllers/recompensa.controller';
import { authenticateJWT, authorizeRoles } from '../middlewares/auth.middleware';
import { asyncHandler } from '../utils/asyncHandler';

/**
 * Rutas de administración (RF05, RF06, RF17). Todo el router exige rol ADMIN:
 * el guard se declara una sola vez y aplica a cualquier ruta futura (RF07).
 */
export const crearAdminRouter = (
  controller: AdminController,
  recompensaController: RecompensaController,
): Router => {
  const router = Router();

  router.use(authenticateJWT, authorizeRoles('ADMIN'));

  router.post('/usuarios', asyncHandler(controller.crearUsuario)); // RF05
  router.get('/usuarios', asyncHandler(controller.listarUsuarios)); // RF06
  router.patch('/usuarios/:id/rol', asyncHandler(controller.cambiarRol)); // RF06
  router.patch('/usuarios/:id/estado', asyncHandler(controller.cambiarEstado)); // RF06

  router.get('/recompensas', asyncHandler(recompensaController.listarAdmin)); // RF17
  router.post('/recompensas', asyncHandler(recompensaController.crear)); // RF17
  router.patch('/recompensas/:id', asyncHandler(recompensaController.actualizar)); // RF17
  router.patch(
    '/recompensas/:id/estado',
    asyncHandler(recompensaController.cambiarEstado),
  ); // RF17

  return router;
};
