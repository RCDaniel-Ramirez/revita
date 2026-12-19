import { MaterialPublico } from '../../../domain/entities/Material';
import { ICatalogoMaterialesRepository } from '../../ports/IMaterialRepository';

/**
 * RF19 (lectura pública): todos los materiales activos, ordenados por nombre y
 * sin paginar. Alimenta el selector de material al crear un reporte (RF08) y
 * muestra los puntos por kilo vigentes.
 */
export class ListarMaterialesActivosUseCase {
  constructor(private readonly materialRepo: ICatalogoMaterialesRepository) {}

  async execute(): Promise<MaterialPublico[]> {
    const materiales = await this.materialRepo.listarActivos();
    return materiales.map((material) => material.aPublico());
  }
}
