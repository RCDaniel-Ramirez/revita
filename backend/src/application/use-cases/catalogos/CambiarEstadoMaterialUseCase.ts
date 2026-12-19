import { MaterialPublico } from '../../../domain/entities/Material';
import { DomainError } from '../../../domain/errors/DomainError';
import { ICatalogoMaterialesRepository } from '../../ports/IMaterialRepository';

export interface CambiarEstadoMaterialInput {
  id: number;
  activo: boolean;
}

/**
 * RF19: activa o desactiva un material.
 * Desactivado sale del catálogo público y no se puede elegir en reportes
 * nuevos (RF08); los reportes ya creados con él todavía pueden recogerse.
 */
export class CambiarEstadoMaterialUseCase {
  constructor(private readonly materialRepo: ICatalogoMaterialesRepository) {}

  async execute(input: CambiarEstadoMaterialInput): Promise<MaterialPublico> {
    const actual = await this.materialRepo.buscarPorId(input.id);
    if (!actual) {
      throw new DomainError('Material no encontrado.', 404);
    }

    const actualizado = await this.materialRepo.cambiarEstado(input.id, input.activo);
    if (!actualizado) {
      throw new DomainError('Material no encontrado.', 404);
    }

    return actualizado.aPublico();
  }
}
