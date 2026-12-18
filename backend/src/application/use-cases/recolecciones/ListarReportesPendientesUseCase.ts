import {
  IReporteRepository,
  ListadoPendientes,
} from '../../ports/IReporteRepository';
import { Paginacion } from '../../ports/paginacion';

export interface ListarReportesPendientesInput extends Paginacion {
  barrioId?: number;
  materialId?: number;
}

export interface ListadoPendientesPublico extends ListadoPendientes {
  page: number;
  limit: number;
}

const MAX_LIMIT = 100;

/**
 * RF11: el gestor lista los reportes por atender y los filtra por barrio y material.
 *
 * Se devuelven solo los PENDIENTE; los recogidos y cancelados ya no son trabajo
 * del gestor. El orden es del más antiguo al más reciente para atender primero
 * lo que más tiempo lleva esperando.
 */
export class ListarReportesPendientesUseCase {
  constructor(private readonly reporteRepo: IReporteRepository) {}

  async execute(input: ListarReportesPendientesInput): Promise<ListadoPendientesPublico> {
    const page = Number.isInteger(input.page) && input.page > 0 ? input.page : 1;
    const limit = Number.isInteger(input.limit) && input.limit > 0
      ? Math.min(input.limit, MAX_LIMIT)
      : 20;

    const resultado = await this.reporteRepo.listarPendientes(
      { barrioId: input.barrioId, materialId: input.materialId },
      { page, limit },
    );

    return { ...resultado, page, limit };
  }
}
