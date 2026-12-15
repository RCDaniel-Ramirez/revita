import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { RolUsuario } from '@prisma/client';

export interface AuthPayload {
  sub: string;
  rol: RolUsuario;
}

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
 */
export const authenticateJWT = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token de acceso requerido.' });
  }

  const token = authHeader.slice(7);
  try {
    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET!) as AuthPayload;
    req.user = { sub: decoded.sub, rol: decoded.rol };
    return next();
  } catch {
    return res.status(401).json({ error: 'Token inválido o expirado.' });
  }
};

/**
 * Guard de roles (RBAC). Bloquea la petición antes de llegar al caso de uso (RF07).
 * Uso: router.post('/recolecciones', authenticateJWT, authorizeRoles('GESTOR', 'ADMIN'), ...)
 */
export const authorizeRoles = (...rolesPermitidos: RolUsuario[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user || !rolesPermitidos.includes(req.user.rol)) {
      return res.status(403).json({ error: 'No tiene permisos para realizar esta acción.' });
    }
    return next();
  };
};
