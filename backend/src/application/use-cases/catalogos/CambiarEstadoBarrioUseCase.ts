import { BarrioPublico } from '../../../domain/entities/Barrio';
import { DomainError } from '../../../domain/errors/DomainError';
import { ICatalogoBarriosRepository } from '../../ports/IBarrioRepository';

export interface CambiarEstadoBarrioInput {
  id: number;
  activo: boolean;
}

/**
 * RF19: activa o desactiva un barrio.
 * Desactivado deja de aparecer en el catálogo y bloquea nuevos registros con
 * ese barrio (RF01); los ciudadanos existentes siguen operando.
 */
export class CambiarEstadoBarrioUseCase {
  constructor(private readonly barrioRepo: ICatalogoBarriosRepository) {}

  async execute(input: CambiarEstadoBarrioInput): Promise<BarrioPublico> {
    const actual = await this.barrioRepo.buscarPorId(input.id);
    if (!actual) {
      throw new DomainError('Barrio no encontrado.', 404);
    }

    const actualizado = await this.barrioRepo.cambiarEstado(input.id, input.activo);
    if (!actualizado) {
      throw new DomainError('Barrio no encontrado.', 404);
    }

    return actualizado.aPublico();
  }
}
