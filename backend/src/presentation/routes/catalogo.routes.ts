import { Router } from 'express';
import { CatalogoController } from '../controllers/catalogo.controller';
import { asyncHandler } from '../utils/asyncHandler';

/**
 * Catálogos públicos de solo lectura (RF19).
 *
 * Sin autenticación: el visitante necesita los barrios activos para
 * registrarse (RF01) y el ciudadano los materiales activos para crear un
 * reporte (RF08). Solo exponen registros activos.
 */
export const crearCatalogoRouter = (controller: CatalogoController): Router => {
  const router = Router();

  router.get('/barrios', asyncHandler(controller.listarBarriosPublicos));
  router.get('/materiales', asyncHandler(controller.listarMaterialesPublicos));

  return router;
};
