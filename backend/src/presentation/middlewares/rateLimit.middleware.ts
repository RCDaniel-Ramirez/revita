import rateLimit from 'express-rate-limit';

/**
 * H-03: límite estricto solo para login y registro (20 req / 15 min por IP).
 * Antes se aplicaba a todo /auth, de modo que GET /me, PATCH /me, /refresh y
 * /logout consumían el mismo cupo y usuarios tras NAT podían recibir 429.
 */
export const crearAuthEstrictoLimiter = (
  max: number = Number(process.env.AUTH_RATE_LIMIT_MAX ?? 20),
) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: Number.isFinite(max) && max > 0 ? max : 20,
    standardHeaders: true,
  });

export const authEstrictoLimiter = crearAuthEstrictoLimiter();
