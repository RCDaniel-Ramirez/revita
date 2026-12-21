import rateLimit from 'express-rate-limit';

/**
 * H-03: límite estricto por IP (20 req / 15 min por defecto).
 * Se crea una instancia separada por ruta sensible para que no compartan cupo.
 * AUTH_RATE_LIMIT_MAX permite elevarlo en pruebas de integración.
 */
export const crearAuthEstrictoLimiter = (
  max: number = Number(process.env.AUTH_RATE_LIMIT_MAX ?? 20),
) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: Number.isFinite(max) && max > 0 ? max : 20,
    standardHeaders: true,
  });

/** Límite para POST /auth/register y POST /auth/login. */
export const authEstrictoLimiter = crearAuthEstrictoLimiter();

/**
 * Límite para PATCH /auth/me: protege el cambio de contraseña (exige verificar
 * la actual) frente a intentos masivos sin afectar GET /me.
 */
export const perfilEstrictoLimiter = crearAuthEstrictoLimiter();
