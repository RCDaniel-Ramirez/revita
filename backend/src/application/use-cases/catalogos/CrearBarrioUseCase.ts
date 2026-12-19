import { Barrio, BarrioPublico } from '../../../domain/entities/Barrio';
import { DomainError } from '../../../domain/errors/DomainError';
import { ICatalogoBarriosRepository } from '../../ports/IBarrioRepository';

export interface CrearBarrioInput {
  nombre: string;
}

/** RF19: el administrador crea un barrio activo con nombre único. */
export class CrearBarrioUseCase {
  constructor(private readonly barrioRepo: ICatalogoBarriosRepository) {}

  async execute(input: CrearBarrioInput): Promise<BarrioPublico> {
    // id 0 es solo para validar invariantes; el id real lo asigna la BD.
    const validado = Barrio.crear({ id: 0, nombre: input.nombre });

    if (await this.barrioRepo.existePorNombre(validado.nombre)) {
      throw new DomainError('Ya existe un barrio con ese nombre.', 409);
    }

    const creado = await this.barrioRepo.crear({ nombre: validado.nombre });
    return creado.aPublico();
  }
}
