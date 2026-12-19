import { Request, Response } from 'express';
import { z } from 'zod';
import { CanjearRecompensaUseCase } from '../../application/use-cases/puntos/CanjearRecompensaUseCase';
import { ObtenerHistorialPuntosUseCase } from '../../application/use-cases/puntos/ObtenerHistorialPuntosUseCase';
import { DomainError } from '../../domain/errors/DomainError';
import {
  canjearRecompensaSchema,
  historialPuntosQuerySchema,
} from '../dtos/puntos.schemas';
import { actorIdOrThrow } from '../utils/request';

export interface PuntosControllerDeps {
  obtenerHistorial: ObtenerHistorialPuntosUseCase;
  canjear: CanjearRecompensaUseCase;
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

export const crearPuntosController = (deps: PuntosControllerDeps) => ({
  historial: async (req: Request, res: Response): Promise<void> => {
    const query = parseOrThrow(historialPuntosQuerySchema, req.query);
    const resultado = await deps.obtenerHistorial.execute({
      ciudadanoId: actorIdOrThrow(req),
      tipo: query.tipo,
      page: query.page,
      limit: query.limit,
    });
    res.status(200).json(resultado);
  },

  canjear: async (req: Request, res: Response): Promise<void> => {
    const dto = parseOrThrow(canjearRecompensaSchema, req.body);
    const resultado = await deps.canjear.execute({
      ciudadanoId: actorIdOrThrow(req),
      recompensaId: dto.recompensaId,
    });
    res.status(201).json({
      canje: {
        movimientoId: resultado.movimientoId,
        recompensaId: dto.recompensaId,
        puntosDescontados: resultado.puntosDescontados,
        saldoRestante: resultado.saldoRestante,
      },
    });
  },
});

export type PuntosController = ReturnType<typeof crearPuntosController>;
