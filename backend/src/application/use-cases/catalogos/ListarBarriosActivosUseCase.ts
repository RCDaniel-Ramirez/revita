import { BarrioPublico } from '../../../domain/entities/Barrio';
import { ICatalogoBarriosRepository } from '../../ports/IBarrioRepository';

/**
 * RF19 (lectura pública): todos los barrios activos, ordenados por nombre y
 * sin paginar. Alimenta el selector del formulario de registro (RF01).
 */
export class ListarBarriosActivosUseCase {
  constructor(private readonly barrioRepo: ICatalogoBarriosRepository) {}

  async execute(): Promise<BarrioPublico[]> {
    const barrios = await this.barrioRepo.listarActivos();
    return barrios.map((barrio) => barrio.aPublico());
  }
}
