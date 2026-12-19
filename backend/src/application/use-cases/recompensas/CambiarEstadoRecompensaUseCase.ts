import { RecompensaPublica } from '../../../domain/entities/Recompensa';
import { DomainError } from '../../../domain/errors/DomainError';
import { IRecompensaRepository } from '../../ports/IRecompensaRepository';

export interface CambiarEstadoRecompensaInput {
  id: number;
  activo: boolean;
}

/**
 * RF17: el administrador activa o desactiva una recompensa.
 * Desactivar no borra: conserva los canjes históricos y solo la oculta del
 * catálogo y bloquea nuevos canjes (RF16).
 */
export class CambiarEstadoRecompensaUseCase {
  constructor(private readonly recompensaRepo: IRecompensaRepository) {}

  async execute(input: CambiarEstadoRecompensaInput): Promise<RecompensaPublica> {
    const actual = await this.recompensaRepo.buscarPorId(input.id);
    if (!actual) {
      throw new DomainError('Recompensa no encontrada.', 404);
    }

    const actualizada = await this.recompensaRepo.cambiarEstado(input.id, input.activo);
    if (!actualizada) {
      throw new DomainError('Recompensa no encontrada.', 404);
    }

    return actualizada.aPublico();
  }
}
