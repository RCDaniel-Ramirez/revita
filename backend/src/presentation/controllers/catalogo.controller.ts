import { Request, Response } from 'express';
import { z } from 'zod';
import { ActualizarBarrioUseCase } from '../../application/use-cases/catalogos/ActualizarBarrioUseCase';
import { ActualizarMaterialUseCase } from '../../application/use-cases/catalogos/ActualizarMaterialUseCase';
import { CambiarEstadoBarrioUseCase } from '../../application/use-cases/catalogos/CambiarEstadoBarrioUseCase';
import { CambiarEstadoMaterialUseCase } from '../../application/use-cases/catalogos/CambiarEstadoMaterialUseCase';
import { CrearBarrioUseCase } from '../../application/use-cases/catalogos/CrearBarrioUseCase';
import { CrearMaterialUseCase } from '../../application/use-cases/catalogos/CrearMaterialUseCase';
import { ListarBarriosActivosUseCase } from '../../application/use-cases/catalogos/ListarBarriosActivosUseCase';
import { ListarBarriosUseCase } from '../../application/use-cases/catalogos/ListarBarriosUseCase';
import { ListarMaterialesActivosUseCase } from '../../application/use-cases/catalogos/ListarMaterialesActivosUseCase';
import { ListarMaterialesUseCase } from '../../application/use-cases/catalogos/ListarMaterialesUseCase';
import { DomainError } from '../../domain/errors/DomainError';
import {
  actualizarBarrioSchema,
  actualizarMaterialSchema,
  cambiarEstadoCatalogoSchema,
  crearBarrioSchema,
  crearMaterialSchema,
  idCatalogoParamSchema,
  listarCatalogoQuerySchema,
} from '../dtos/catalogo.schemas';

export interface CatalogoControllerDeps {
  listarBarriosActivos: ListarBarriosActivosUseCase;
  listarBarrios: ListarBarriosUseCase;
  crearBarrio: CrearBarrioUseCase;
  actualizarBarrio: ActualizarBarrioUseCase;
  cambiarEstadoBarrio: CambiarEstadoBarrioUseCase;
  listarMaterialesActivos: ListarMaterialesActivosUseCase;
  listarMateriales: ListarMaterialesUseCase;
  crearMaterial: CrearMaterialUseCase;
  actualizarMaterial: ActualizarMaterialUseCase;
  cambiarEstadoMaterial: CambiarEstadoMaterialUseCase;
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

export const crearCatalogoController = (deps: CatalogoControllerDeps) => ({
  // --- Lectura pública (RF01, RF08, RF19) ---
  listarBarriosPublicos: async (_req: Request, res: Response): Promise<void> => {
    const items = await deps.listarBarriosActivos.execute();
    res.status(200).json({ items });
  },

  listarMaterialesPublicos: async (_req: Request, res: Response): Promise<void> => {
    const items = await deps.listarMaterialesActivos.execute();
    res.status(200).json({ items });
  },

  // --- Administración de barrios (RF19) ---
  listarBarriosAdmin: async (req: Request, res: Response): Promise<void> => {
    const query = parseOrThrow(listarCatalogoQuerySchema, req.query);
    const resultado = await deps.listarBarrios.execute({
      activo: query.activo,
      page: query.page,
      limit: query.limit,
    });
    res.status(200).json(resultado);
  },

  crearBarrio: async (req: Request, res: Response): Promise<void> => {
    const dto = parseOrThrow(crearBarrioSchema, req.body);
    const barrio = await deps.crearBarrio.execute(dto);
    res.status(201).json({ barrio });
  },

  actualizarBarrio: async (req: Request, res: Response): Promise<void> => {
    const { id } = parseOrThrow(idCatalogoParamSchema, req.params);
    const dto = parseOrThrow(actualizarBarrioSchema, req.body);
    const barrio = await deps.actualizarBarrio.execute({ id, nombre: dto.nombre });
    res.status(200).json({ barrio });
  },

  cambiarEstadoBarrio: async (req: Request, res: Response): Promise<void> => {
    const { id } = parseOrThrow(idCatalogoParamSchema, req.params);
    const { activo } = parseOrThrow(cambiarEstadoCatalogoSchema, req.body);
    const barrio = await deps.cambiarEstadoBarrio.execute({ id, activo });
    res.status(200).json({ barrio });
  },

  // --- Administración de materiales (RF19) ---
  listarMaterialesAdmin: async (req: Request, res: Response): Promise<void> => {
    const query = parseOrThrow(listarCatalogoQuerySchema, req.query);
    const resultado = await deps.listarMateriales.execute({
      activo: query.activo,
      page: query.page,
      limit: query.limit,
    });
    res.status(200).json(resultado);
  },

  crearMaterial: async (req: Request, res: Response): Promise<void> => {
    const dto = parseOrThrow(crearMaterialSchema, req.body);
    const material = await deps.crearMaterial.execute(dto);
    res.status(201).json({ material });
  },

  actualizarMaterial: async (req: Request, res: Response): Promise<void> => {
    const { id } = parseOrThrow(idCatalogoParamSchema, req.params);
    const dto = parseOrThrow(actualizarMaterialSchema, req.body);
    const material = await deps.actualizarMaterial.execute({ id, ...dto });
    res.status(200).json({ material });
  },

  cambiarEstadoMaterial: async (req: Request, res: Response): Promise<void> => {
    const { id } = parseOrThrow(idCatalogoParamSchema, req.params);
    const { activo } = parseOrThrow(cambiarEstadoCatalogoSchema, req.body);
    const material = await deps.cambiarEstadoMaterial.execute({ id, activo });
    res.status(200).json({ material });
  },
});

export type CatalogoController = ReturnType<typeof crearCatalogoController>;
