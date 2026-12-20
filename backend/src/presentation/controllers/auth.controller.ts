import { Request, Response } from 'express';
import { z } from 'zod';
import { DomainError } from '../../domain/errors/DomainError';
import { ActualizarPerfilUseCase } from '../../application/use-cases/auth/ActualizarPerfilUseCase';
import { LoginUseCase } from '../../application/use-cases/auth/LoginUseCase';
import { LogoutUseCase } from '../../application/use-cases/auth/LogoutUseCase';
import { ObtenerPerfilUseCase } from '../../application/use-cases/auth/ObtenerPerfilUseCase';
import { RefrescarTokenUseCase } from '../../application/use-cases/auth/RefrescarTokenUseCase';
import { RegistrarCiudadanoUseCase } from '../../application/use-cases/auth/RegistrarCiudadanoUseCase';
import {
  actualizarPerfilSchema,
  loginSchema,
  logoutSchema,
  refreshSchema,
  registroSchema,
} from '../dtos/auth.schemas';
import { actorIdOrThrow } from '../utils/request';

export interface AuthControllerDeps {
  registrarCiudadano: RegistrarCiudadanoUseCase;
  login: LoginUseCase;
  refrescarToken: RefrescarTokenUseCase;
  logout: LogoutUseCase;
  obtenerPerfil: ObtenerPerfilUseCase;
  actualizarPerfil: ActualizarPerfilUseCase;
}

/** Valida con Zod y convierte el primer error en DomainError 400 (RNF13). */
const parseOrThrow = <T>(schema: z.ZodType<T>, input: unknown): T => {
  const resultado = schema.safeParse(input);
  if (!resultado.success) {
    throw new DomainError(
      resultado.error.issues[0]?.message ?? 'Datos de entrada inválidos.',
      400,
    );
  }
  return resultado.data;
};

export const crearAuthController = (deps: AuthControllerDeps) => ({
  registrar: async (req: Request, res: Response): Promise<void> => {
    const dto = parseOrThrow(registroSchema, req.body);
    const usuario = await deps.registrarCiudadano.execute(dto);
    res.status(201).json({ usuario });
  },

  login: async (req: Request, res: Response): Promise<void> => {
    const dto = parseOrThrow(loginSchema, req.body);
    const resultado = await deps.login.execute(dto);
    res.status(200).json(resultado);
  },

  refrescar: async (req: Request, res: Response): Promise<void> => {
    const dto = parseOrThrow(refreshSchema, req.body);
    const resultado = await deps.refrescarToken.execute(dto);
    res.status(200).json(resultado);
  },

  logout: async (req: Request, res: Response): Promise<void> => {
    const dto = parseOrThrow(logoutSchema, req.body);
    await deps.logout.execute(dto);
    res.status(204).send();
  },

  perfil: async (req: Request, res: Response): Promise<void> => {
    // authenticateJWT garantiza req.user; si faltara, es un error de montaje de ruta.
    const usuarioId = req.user?.sub;
    if (!usuarioId) {
      throw new DomainError('Token de acceso requerido.', 401);
    }
    const usuario = await deps.obtenerPerfil.execute({ usuarioId });
    res.status(200).json({ usuario });
  },

  actualizarPerfil: async (req: Request, res: Response): Promise<void> => {
    const dto = parseOrThrow(actualizarPerfilSchema, req.body);
    const usuario = await deps.actualizarPerfil.execute({
      usuarioId: actorIdOrThrow(req),
      ...dto,
    });
    res.status(200).json({ usuario });
  },
});

export type AuthController = ReturnType<typeof crearAuthController>;
