import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { authenticateJWT } from '../middlewares/auth.middleware';
import { authEstrictoLimiter, perfilEstrictoLimiter } from '../middlewares/rateLimit.middleware';
import { asyncHandler } from '../utils/asyncHandler';

/**
 * Rutas del módulo de autenticación bajo /api/v1/auth.
 * H-03: el rate limit estricto (20 req / 15 min) aplica solo a login, registro
 * y actualización de perfil. /me (GET), /refresh y /logout usan el límite
 * general de /api/v1 (300 req / 15 min).
 */
export const crearAuthRouter = (controller: AuthController): Router => {
  const router = Router();

  router.post('/register', authEstrictoLimiter, asyncHandler(controller.registrar)); // RF01
  router.post('/login', authEstrictoLimiter, asyncHandler(controller.login)); // RF02
  router.post('/refresh', asyncHandler(controller.refrescar)); // RNF04
  router.post('/logout', asyncHandler(controller.logout)); // RF02
  router.get('/me', authenticateJWT, asyncHandler(controller.perfil)); // RF04, RF07
  router.patch(
    '/me',
    perfilEstrictoLimiter,
    authenticateJWT,
    asyncHandler(controller.actualizarPerfil),
  ); // RF04

  return router;
};
