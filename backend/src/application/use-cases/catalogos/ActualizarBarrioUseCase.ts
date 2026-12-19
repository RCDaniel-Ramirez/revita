import { Barrio, BarrioPublico } from '../../../domain/entities/Barrio';
import { DomainError } from '../../../domain/errors/DomainError';
import { ICatalogoBarriosRepository } from '../../ports/IBarrioRepository';

export interface ActualizarBarrioInput {
  id: number;
  nombre?: string;
}

/** RF19: el administrador edita el nombre de un barrio. */
export class ActualizarBarrioUseCase {
  constructor(private readonly barrioRepo: ICatalogoBarriosRepository) {}

  async execute(input: ActualizarBarrioInput): Promise<BarrioPublico> {
    if (input.nombre === undefined) {
      throw new DomainError('Debe indicar el nombre a actualizar.', 400);
    }

    const actual = await this.barrioRepo.buscarPorId(input.id);
    if (!actual) {
      throw new DomainError('Barrio no encontrado.', 404);
    }

    const actualizado = actual.actualizar({ nombre: input.nombre });

    if (
      actualizado.nombre.toLocaleLowerCase('es') !==
        actual.nombre.toLocaleLowerCase('es') &&
      (await this.barrioRepo.existePorNombre(actualizado.nombre, input.id))
    ) {
      throw new DomainError('Ya existe un barrio con ese nombre.', 409);
    }

    const guardado = await this.barrioRepo.actualizar(input.id, {
      nombre: actualizado.nombre,
    });
    if (!guardado) {
      throw new DomainError('Barrio no encontrado.', 404);
    }

    return guardado.aPublico();
  }
}
