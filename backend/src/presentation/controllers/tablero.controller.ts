import { Request, Response } from 'express';
import { ObtenerTableroPublicoUseCase } from '../../application/use-cases/tablero/ObtenerTableroPublicoUseCase';

export interface TableroControllerDeps {
  obtenerTableroPublico: ObtenerTableroPublicoUseCase;
}

export const crearTableroController = (deps: TableroControllerDeps) => ({
  /** RF18: métricas públicas de reciclaje por barrio y material. */
  obtenerPublico: async (_req: Request, res: Response): Promise<void> => {
    const tablero = await deps.obtenerTableroPublico.execute();
    res.status(200).json({ tablero });
  },
});

export type TableroController = ReturnType<typeof crearTableroController>;
