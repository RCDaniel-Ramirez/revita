import { NextFunction, Request, Response } from 'express';
import { beforeAll, describe, expect, it, vi } from 'vitest';

process.env.JWT_ACCESS_SECRET = 'secreto-de-prueba-para-access-token-1234567890';

type AuthMiddleware = typeof import('../../../src/presentation/middlewares/auth.middleware');
type TokenModule = typeof import('../../../src/infrastructure/security/JwtTokenService');

let authenticateJWT: AuthMiddleware['authenticateJWT'];
let authorizeRoles: AuthMiddleware['authorizeRoles'];
let JwtTokenService: TokenModule['JwtTokenService'];

beforeAll(async () => {
  const auth = await import('../../../src/presentation/middlewares/auth.middleware');
  const jwt = await import('../../../src/infrastructure/security/JwtTokenService');
  authenticateJWT = auth.authenticateJWT;
  authorizeRoles = auth.authorizeRoles;
  JwtTokenService = jwt.JwtTokenService;
});

const crearRespuesta = () => {
  const status = vi.fn();
  const json = vi.fn();
  const res = { status, json } as unknown as Response;
  status.mockReturnValue(res);
  return { res, status, json };
};

describe('authenticateJWT (RNF02)', () => {
  it('responde 401 si falta el header Authorization', () => {
    const { res, status, json } = crearRespuesta();
    const next = vi.fn() as NextFunction;

    authenticateJWT({ headers: {} } as Request, res, next);

    expect(status).toHaveBeenCalledWith(401);
    expect(json).toHaveBeenCalledWith({ error: 'Token de acceso requerido.' });
    expect(next).not.toHaveBeenCalled();
  });

  it('responde 401 si el esquema no es Bearer', () => {
    const { res, status } = crearRespuesta();
    const next = vi.fn() as NextFunction;

    authenticateJWT(
      { headers: { authorization: 'Basic abc' } } as Request,
      res,
      next,
    );

    expect(status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('responde 401 con un token inválido', () => {
    const { res, status, json } = crearRespuesta();
    const next = vi.fn() as NextFunction;

    authenticateJWT(
      { headers: { authorization: 'Bearer token-falso' } } as Request,
      res,
      next,
    );

    expect(status).toHaveBeenCalledWith(401);
    expect(json).toHaveBeenCalledWith({ error: 'Token inválido o expirado.' });
    expect(next).not.toHaveBeenCalled();
  });

  it('adjunta el payload firmado y llama a next con un token válido', () => {
    const tokenService = new JwtTokenService();
    const token = tokenService.firmarAccessToken({
      sub: '88888888-8888-4888-8888-888888888888',
      rol: 'GESTOR',
    });
    const { res, status } = crearRespuesta();
    const next = vi.fn() as NextFunction;
    const req = {
      headers: { authorization: `Bearer ${token}` },
    } as Request;

    authenticateJWT(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(status).not.toHaveBeenCalled();
    expect(req.user).toEqual({
      sub: '88888888-8888-4888-8888-888888888888',
      rol: 'GESTOR',
    });
  });
});

describe('authorizeRoles (RF07)', () => {
  it('permite cuando el rol está en la lista', () => {
    const { res, status } = crearRespuesta();
    const next = vi.fn() as NextFunction;
    const req = {
      user: { sub: 'id', rol: 'ADMIN' },
    } as Request;

    authorizeRoles('ADMIN', 'GESTOR')(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(status).not.toHaveBeenCalled();
  });

  it('responde 403 cuando el rol no está permitido o no hay usuario', () => {
    const { res, status, json } = crearRespuesta();
    const next = vi.fn() as NextFunction;

    authorizeRoles('ADMIN')({ user: { sub: 'id', rol: 'CIUDADANO' } } as Request, res, next);
    authorizeRoles('ADMIN')({} as Request, res, next);

    expect(status).toHaveBeenNthCalledWith(1, 403);
    expect(status).toHaveBeenNthCalledWith(2, 403);
    expect(json).toHaveBeenCalledWith({
      error: 'No tiene permisos para realizar esta acción.',
    });
    expect(next).not.toHaveBeenCalled();
  });
});
