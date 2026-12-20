import { Request, Response, NextFunction } from 'express';
import { AuthPayload } from '../../application/ports/ITokenService';
import { Rol } from '../../domain/entities/Usuario';
import { tokenService } from '../../infrastructure/security/tokenService';

declare global {
  namespace Express {
    interface Request {
      user?: AuthPayload;
    }
  }
}

/**
 * Verifica la firma y expiración del Access Token (RNF02).
 * La API no confía en el rol que muestre el cliente: lo lee del token firmado.
 * La verificación se delega en JwtTokenService para no duplicar jsonwebtoken
 * ni depender del enum de Prisma en la capa de presentación.
 */
export const authenticateJWT = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token de acceso requerido.' });
  }

  const token = authHeader.slice(7);
  try {
    req.user = tokenService.verificarAccessToken(token);
    return next();
  } catch {
    return res.status(401).json({ error: 'Token inválido o expirado.' });
  }
};

/**
 * Guard de roles (RBAC). Bloquea la petición antes de llegar al caso de uso (RF07).
 * Uso: router.post('/recolecciones', authenticateJWT, authorizeRoles('GESTOR', 'ADMIN'), ...)
 */
export const authorizeRoles = (...rolesPermitidos: Rol[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user || !rolesPermitidos.includes(req.user.rol)) {
      return res.status(403).json({ error: 'No tiene permisos para realizar esta acción.' });
    }
    return next();
  };
};
