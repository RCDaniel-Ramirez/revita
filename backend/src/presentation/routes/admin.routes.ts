import { Router, RequestHandler } from 'express';
import { AdminController } from '../controllers/admin.controller';
import { CatalogoController } from '../controllers/catalogo.controller';
import { RecompensaController } from '../controllers/recompensa.controller';
import { authenticateJWT, authorizeRoles } from '../middlewares/auth.middleware';
import { asyncHandler } from '../utils/asyncHandler';

export interface AdminRouterDeps {
  admin: AdminController;
  recompensas: RecompensaController;
  catalogo: CatalogoController;
  /**
   * H-02: revalidación del actor en BD. Se inyecta desde el composition root
   * para que la ruta no dependa directamente de Prisma.
   */
  revalidarActorActivo: RequestHandler;
}

/**
 * Rutas de administración (RF05, RF06, RF17, RF19). Todo el router exige rol
 * ADMIN: el guard se declara una sola vez y aplica a cualquier ruta futura (RF07).
 * Además se revalida en BD que el administrador siga activo y con rol ADMIN
 * (H-02), porque el access token es stateless y puede seguir vigente tras una
 * degradación o desactivación.
 */
export const crearAdminRouter = ({
  admin,
  recompensas,
  catalogo,
  revalidarActorActivo,
}: AdminRouterDeps): Router => {
  const router = Router();

  router.use(authenticateJWT, authorizeRoles('ADMIN'), revalidarActorActivo);

  router.post('/usuarios', asyncHandler(admin.crearUsuario)); // RF05
  router.get('/usuarios', asyncHandler(admin.listarUsuarios)); // RF06
  router.patch('/usuarios/:id/rol', asyncHandler(admin.cambiarRol)); // RF06
  router.patch('/usuarios/:id/estado', asyncHandler(admin.cambiarEstado)); // RF06

  router.get('/recompensas', asyncHandler(recompensas.listarAdmin)); // RF17
  router.post('/recompensas', asyncHandler(recompensas.crear)); // RF17
  router.patch('/recompensas/:id', asyncHandler(recompensas.actualizar)); // RF17
  router.patch('/recompensas/:id/estado', asyncHandler(recompensas.cambiarEstado)); // RF17

  router.get('/barrios', asyncHandler(catalogo.listarBarriosAdmin)); // RF19
  router.post('/barrios', asyncHandler(catalogo.crearBarrio)); // RF19
  router.patch('/barrios/:id', asyncHandler(catalogo.actualizarBarrio)); // RF19
  router.patch('/barrios/:id/estado', asyncHandler(catalogo.cambiarEstadoBarrio)); // RF19

  router.get('/materiales', asyncHandler(catalogo.listarMaterialesAdmin)); // RF19
  router.post('/materiales', asyncHandler(catalogo.crearMaterial)); // RF19
  router.patch('/materiales/:id', asyncHandler(catalogo.actualizarMaterial)); // RF19
  router.patch(
    '/materiales/:id/estado',
    asyncHandler(catalogo.cambiarEstadoMaterial),
  ); // RF19

  return router;
};
