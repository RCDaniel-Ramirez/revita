import { RecompensaPublica } from '../../../domain/entities/Recompensa';
import { IRecompensaRepository } from '../../ports/IRecompensaRepository';
import { Paginacion } from '../../ports/paginacion';

export interface ListarRecompensasInput extends Paginacion {
  activo?: boolean;
}

export interface ListadoRecompensasPublico {
  items: RecompensaPublica[];
  total: number;
  page: number;
  limit: number;
}

const MAX_LIMIT = 100;

/**
 * RF16, RF17: catálogo de recompensas.
 * El ciudadano lo consume con activo=true (solo disponibles); el administrador
 * puede ver todas para gestionarlas.
 */
export class ListarRecompensasUseCase {
  constructor(private readonly recompensaRepo: IRecompensaRepository) {}

  async execute(input: ListarRecompensasInput): Promise<ListadoRecompensasPublico> {
    const page = Number.isInteger(input.page) && input.page > 0 ? input.page : 1;
    const limit = Number.isInteger(input.limit) && input.limit > 0
      ? Math.min(input.limit, MAX_LIMIT)
      : 20;

    const resultado = await this.recompensaRepo.listar(
      { activo: input.activo },
      { page, limit },
    );

    return {
      items: resultado.items.map((recompensa) => recompensa.aPublico()),
      total: resultado.total,
      page,
      limit,
    };
  }
}
