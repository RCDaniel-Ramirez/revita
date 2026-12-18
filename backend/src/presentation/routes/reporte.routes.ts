import { Router } from 'express';
import { ReporteController } from '../controllers/reporte.controller';
import { authenticateJWT, authorizeRoles } from '../middlewares/auth.middleware';
import { uploadMemory, validateAndSaveImage } from '../middlewares/upload.middleware';
import { asyncHandler } from '../utils/asyncHandler';

/**
 * Rutas de reportes del ciudadano (RF08-RF10).
 * Todo el router exige autenticación y rol CIUDADANO o ADMIN (RF07).
 */
export const crearReporteRouter = (controller: ReporteController): Router => {
  const router = Router();

  router.use(authenticateJWT, authorizeRoles('CIUDADANO', 'ADMIN'));

  // La imagen se valida y re-codifica antes de llegar al controlador (RNF14).
  router.post(
    '/',
    uploadMemory,
    asyncHandler(validateAndSaveImage),
    asyncHandler(controller.crear),
  ); // RF08, RF09

  router.get('/mios', asyncHandler(controller.listarMios)); // RF10
  router.patch('/:id/cancelar', asyncHandler(controller.cancelar)); // RF10

  return router;
};
