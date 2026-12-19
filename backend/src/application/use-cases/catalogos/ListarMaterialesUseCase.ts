import { MaterialPublico } from '../../../domain/entities/Material';
import { ICatalogoMaterialesRepository } from '../../ports/IMaterialRepository';
import { Paginacion } from '../../ports/paginacion';

export interface ListarMaterialesInput extends Paginacion {
  activo?: boolean;
}

export interface ListadoMaterialesPublico {
  items: MaterialPublico[];
  total: number;
  page: number;
  limit: number;
}

const MAX_LIMIT = 100;

/**
 * RF19: listado paginado para el administrador (activos e inactivos).
 * El catálogo público usa ListarMaterialesActivosUseCase.
 */
export class ListarMaterialesUseCase {
  constructor(private readonly materialRepo: ICatalogoMaterialesRepository) {}

  async execute(input: ListarMaterialesInput): Promise<ListadoMaterialesPublico> {
    const page = Number.isInteger(input.page) && input.page > 0 ? input.page : 1;
    const limit = Number.isInteger(input.limit) && input.limit > 0
      ? Math.min(input.limit, MAX_LIMIT)
      : 20;

    const resultado = await this.materialRepo.listar(
      { activo: input.activo },
      { page, limit },
    );

    return {
      items: resultado.items.map((material) => material.aPublico()),
      total: resultado.total,
      page,
      limit,
    };
  }
}
