import { ReportePublico } from '../../../domain/entities/Reporte';
import { DomainError } from '../../../domain/errors/DomainError';
import { IReporteRepository } from '../../ports/IReporteRepository';

export interface CancelarReporteInput {
  reporteId: string;
  ciudadanoId: string;
}

/**
 * RF10: el ciudadano cancela un reporte propio mientras siga PENDIENTE.
 *
 * Se distingue 404 (no existe), 403 (es de otro) y 409 (ya fue atendido) para
 * que el cliente muestre un mensaje correcto. La cancelación final se hace con
 * un UPDATE condicionado al estado PENDIENTE, de modo que una recolección
 * simultánea del gestor no pueda quedar en un estado inconsistente.
 */
export class CancelarReporteUseCase {
  constructor(private readonly reporteRepo: IReporteRepository) {}

  async execute(input: CancelarReporteInput): Promise<ReportePublico> {
    const reporte = await this.reporteRepo.buscarPorId(input.reporteId);
    if (!reporte) {
      throw new DomainError('Reporte no encontrado.', 404);
    }

    if (reporte.ciudadanoId !== input.ciudadanoId) {
      throw new DomainError('No puede cancelar un reporte que no le pertenece.', 403);
    }

    if (!reporte.estaPendiente()) {
      throw new DomainError('Solo se pueden cancelar reportes pendientes.', 409);
    }

    const cancelado = await this.reporteRepo.cancelar(input.reporteId);
    if (!cancelado) {
      throw new DomainError('El reporte ya fue atendido por un gestor.', 409);
    }

    return cancelado.aPublico();
  }
}
