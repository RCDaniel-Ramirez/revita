import { Request, Response } from 'express';
import { z } from 'zod';
import { ActualizarRecompensaUseCase } from '../../application/use-cases/recompensas/ActualizarRecompensaUseCase';
import { CambiarEstadoRecompensaUseCase } from '../../application/use-cases/recompensas/CambiarEstadoRecompensaUseCase';
import { CrearRecompensaUseCase } from '../../application/use-cases/recompensas/CrearRecompensaUseCase';
import { ListarRecompensasUseCase } from '../../application/use-cases/recompensas/ListarRecompensasUseCase';
import { DomainError } from '../../domain/errors/DomainError';
import {
  actualizarRecompensaSchema,
  cambiarEstadoRecompensaSchema,
  crearRecompensaSchema,
  idRecompensaParamSchema,
  listarRecompensasQuerySchema,
} from '../dtos/recompensa.schemas';

export interface RecompensaControllerDeps {
  listarRecompensas: ListarRecompensasUseCase;
  crearRecompensa: CrearRecompensaUseCase;
  actualizarRecompensa: ActualizarRecompensaUseCase;
  cambiarEstadoRecompensa: CambiarEstadoRecompensaUseCase;
}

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

export const crearRecompensaController = (deps: RecompensaControllerDeps) => ({
  /** Catálogo del ciudadano: solo recompensas activas (RF16). */
  listarActivas: async (req: Request, res: Response): Promise<void> => {
    const query = parseOrThrow(listarRecompensasQuerySchema, req.query);
    const resultado = await deps.listarRecompensas.execute({
      activo: true,
      page: query.page,
      limit: query.limit,
    });
    res.status(200).json(resultado);
  },

  /** Catálogo del administrador: activas e inactivas (RF17). */
  listarAdmin: async (req: Request, res: Response): Promise<void> => {
    const query = parseOrThrow(listarRecompensasQuerySchema, req.query);
    const resultado = await deps.listarRecompensas.execute({
      activo: query.activo,
      page: query.page,
      limit: query.limit,
    });
    res.status(200).json(resultado);
  },

  crear: async (req: Request, res: Response): Promise<void> => {
    const dto = parseOrThrow(crearRecompensaSchema, req.body);
    const recompensa = await deps.crearRecompensa.execute(dto);
    res.status(201).json({ recompensa });
  },

  actualizar: async (req: Request, res: Response): Promise<void> => {
    const { id } = parseOrThrow(idRecompensaParamSchema, req.params);
    const dto = parseOrThrow(actualizarRecompensaSchema, req.body);
    const recompensa = await deps.actualizarRecompensa.execute({ id, ...dto });
    res.status(200).json({ recompensa });
  },

  cambiarEstado: async (req: Request, res: Response): Promise<void> => {
    const { id } = parseOrThrow(idRecompensaParamSchema, req.params);
    const { activo } = parseOrThrow(cambiarEstadoRecompensaSchema, req.body);
    const recompensa = await deps.cambiarEstadoRecompensa.execute({ id, activo });
    res.status(200).json({ recompensa });
  },
});

export type RecompensaController = ReturnType<typeof crearRecompensaController>;
