import { Router } from 'express';
import { ReporteController } from '../controllers/reporte.controller';
import { authenticateJWT, authorizeRoles } from '../middlewares/auth.middleware';
import { uploadMemory } from '../middlewares/upload.middleware';
import { asyncHandler } from '../utils/asyncHandler';

/**
 * Rutas de reportes del ciudadano (RF08-RF10).
 * Todo el router exige autenticación y rol CIUDADANO o ADMIN (RF07).
 */
export const crearReporteRouter = (controller: ReporteController): Router => {
  const router = Router();

  router.use(authenticateJWT, authorizeRoles('CIUDADANO', 'ADMIN'));

  // Multer deja la foto en memoria; el controlador valida el formulario, guarda
  // la imagen re-codificada y elimina el archivo si el reporte no se crea (RNF14).
  router.post(
    '/',
    uploadMemory,
    asyncHandler(controller.crear),
  ); // RF08, RF09

  router.get('/mios', asyncHandler(controller.listarMios)); // RF10
  router.patch('/:id/cancelar', asyncHandler(controller.cancelar)); // RF10

  return router;
};
