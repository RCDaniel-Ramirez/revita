import { EstadoReporte, ReportePublico } from '../../../domain/entities/Reporte';
import { IReporteRepository } from '../../ports/IReporteRepository';
import { Paginacion } from '../../ports/paginacion';

export interface ListarMisReportesInput extends Paginacion {
  ciudadanoId: string;
  estado?: EstadoReporte;
}

export interface ListadoReportesPublicos {
  items: ReportePublico[];
  total: number;
  page: number;
  limit: number;
}

const MAX_LIMIT = 100;

/** RF10: el ciudadano consulta el estado de sus propios reportes. */
export class ListarMisReportesUseCase {
  constructor(private readonly reporteRepo: IReporteRepository) {}

  async execute(input: ListarMisReportesInput): Promise<ListadoReportesPublicos> {
    const page = Number.isInteger(input.page) && input.page > 0 ? input.page : 1;
    const limit = Number.isInteger(input.limit) && input.limit > 0
      ? Math.min(input.limit, MAX_LIMIT)
      : 20;

    const resultado = await this.reporteRepo.listarPorCiudadano(
      input.ciudadanoId,
      { estado: input.estado },
      { page, limit },
    );

    return {
      items: resultado.items.map((reporte) => reporte.aPublico()),
      total: resultado.total,
      page,
      limit,
    };
  }
}
