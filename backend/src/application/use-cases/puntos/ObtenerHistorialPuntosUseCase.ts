import { DomainError } from '../../../domain/errors/DomainError';
import {
  IPuntosRepository,
  MovimientoPuntosPublico,
  TipoMovimiento,
} from '../../ports/IPuntosRepository';
import { Paginacion } from '../../ports/paginacion';

export interface ObtenerHistorialPuntosInput extends Paginacion {
  ciudadanoId: string;
  tipo?: TipoMovimiento;
}

export interface HistorialPuntosPublico {
  saldoPuntos: number;
  items: MovimientoPuntosPublico[];
  total: number;
  page: number;
  limit: number;
}

const MAX_LIMIT = 100;

/**
 * RF15: saldo actual y detalle de los puntos ganados y canjeados.
 *
 * El saldo se lee de usuarios (fuente de verdad para mostrar) y el detalle del
 * ledger movimientos_puntos, que es el respaldo auditable de cada cambio.
 */
export class ObtenerHistorialPuntosUseCase {
  constructor(private readonly puntosRepo: IPuntosRepository) {}

  async execute(input: ObtenerHistorialPuntosInput): Promise<HistorialPuntosPublico> {
    const saldoPuntos = await this.puntosRepo.obtenerSaldo(input.ciudadanoId);
    if (saldoPuntos === null) {
      throw new DomainError('Usuario no encontrado.', 404);
    }

    const page = Number.isInteger(input.page) && input.page > 0 ? input.page : 1;
    const limit = Number.isInteger(input.limit) && input.limit > 0
      ? Math.min(input.limit, MAX_LIMIT)
      : 20;

    const resultado = await this.puntosRepo.listarMovimientos(
      input.ciudadanoId,
      { tipo: input.tipo },
      { page, limit },
    );

    return {
      saldoPuntos,
      items: resultado.items,
      total: resultado.total,
      page,
      limit,
    };
  }
}
