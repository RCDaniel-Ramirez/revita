import { Request, Response } from 'express';
import { CanjearRecompensaUseCase } from '../../application/use-cases/puntos/CanjearRecompensaUseCase';
import { ObtenerHistorialPuntosUseCase } from '../../application/use-cases/puntos/ObtenerHistorialPuntosUseCase';
import {
  canjearRecompensaSchema,
  historialPuntosQuerySchema,
} from '../dtos/puntos.schemas';
import { actorIdOrThrow } from '../utils/request';
import { parseOrThrow } from '../utils/validation';

export interface PuntosControllerDeps {
  obtenerHistorial: ObtenerHistorialPuntosUseCase;
  canjear: CanjearRecompensaUseCase;
}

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
