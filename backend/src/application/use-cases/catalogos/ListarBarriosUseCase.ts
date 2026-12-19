import { BarrioPublico } from '../../../domain/entities/Barrio';
import { ICatalogoBarriosRepository } from '../../ports/IBarrioRepository';
import { Paginacion } from '../../ports/paginacion';

export interface ListarBarriosInput extends Paginacion {
  activo?: boolean;
}

export interface ListadoBarriosPublico {
  items: BarrioPublico[];
  total: number;
  page: number;
  limit: number;
}

const MAX_LIMIT = 100;

/**
 * RF19: listado paginado para el administrador (activos e inactivos).
 * El catálogo público usa ListarBarriosActivosUseCase.
 */
export class ListarBarriosUseCase {
  constructor(private readonly barrioRepo: ICatalogoBarriosRepository) {}

  async execute(input: ListarBarriosInput): Promise<ListadoBarriosPublico> {
    const page = Number.isInteger(input.page) && input.page > 0 ? input.page : 1;
    const limit = Number.isInteger(input.limit) && input.limit > 0
      ? Math.min(input.limit, MAX_LIMIT)
      : 20;

    const resultado = await this.barrioRepo.listar(
      { activo: input.activo },
      { page, limit },
    );

    return {
      items: resultado.items.map((barrio) => barrio.aPublico()),
      total: resultado.total,
      page,
      limit,
    };
  }
}
