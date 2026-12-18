import { Request, Response } from 'express';
import { z } from 'zod';
import { ListarReportesPendientesUseCase } from '../../application/use-cases/recolecciones/ListarReportesPendientesUseCase';
import { RegistrarRecoleccionUseCase } from '../../application/use-cases/recolecciones/RegistrarRecoleccionUseCase';
import { DomainError } from '../../domain/errors/DomainError';
import {
  listarPendientesQuerySchema,
  registrarRecoleccionSchema,
} from '../dtos/recoleccion.schemas';
import { actorIdOrThrow } from '../utils/request';

export interface RecoleccionControllerDeps {
  listarPendientes: ListarReportesPendientesUseCase;
  registrarRecoleccion: RegistrarRecoleccionUseCase;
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

export const crearRecoleccionController = (deps: RecoleccionControllerDeps) => ({
  listarPendientes: async (req: Request, res: Response): Promise<void> => {
    const query = parseOrThrow(listarPendientesQuerySchema, req.query);
    const resultado = await deps.listarPendientes.execute({
      barrioId: query.barrioId,
      materialId: query.materialId,
      page: query.page,
      limit: query.limit,
    });
    res.status(200).json(resultado);
  },

  registrar: async (req: Request, res: Response): Promise<void> => {
    const dto = parseOrThrow(registrarRecoleccionSchema, req.body);
    const gestorId = actorIdOrThrow(req);
    const resultado = await deps.registrarRecoleccion.execute({
      reporteId: dto.reporteId,
      gestorId,
      pesoKg: dto.pesoKg,
    });
    res.status(201).json({
      recoleccion: {
        id: resultado.recoleccionId,
        reporteId: dto.reporteId,
        gestorId,
        pesoKg: dto.pesoKg,
        puntosGenerados: resultado.puntosGenerados,
      },
    });
  },
});

export type RecoleccionController = ReturnType<typeof crearRecoleccionController>;
