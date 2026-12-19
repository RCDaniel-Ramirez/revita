import { MaterialPublico } from '../../../domain/entities/Material';
import { DomainError } from '../../../domain/errors/DomainError';
import { ICatalogoMaterialesRepository } from '../../ports/IMaterialRepository';

export interface ActualizarMaterialInput {
  id: number;
  nombre?: string;
  puntosPorKilo?: number;
}

/**
 * RF19: el administrador edita nombre o puntos por kilo de un material.
 * Cambiar los puntos por kilo solo afecta recolecciones futuras (RF14): las
 * recolecciones pasadas guardaron sus propios puntosGenerados.
 */
export class ActualizarMaterialUseCase {
  constructor(private readonly materialRepo: ICatalogoMaterialesRepository) {}

  async execute(input: ActualizarMaterialInput): Promise<MaterialPublico> {
    const { id, nombre, puntosPorKilo } = input;

    if (nombre === undefined && puntosPorKilo === undefined) {
      throw new DomainError(
        'Debe indicar al menos un campo para actualizar el material.',
        400,
      );
    }

    const actual = await this.materialRepo.buscarPorId(id);
    if (!actual) {
      throw new DomainError('Material no encontrado.', 404);
    }

    const actualizado = actual.actualizar({ nombre, puntosPorKilo });

    if (
      nombre !== undefined &&
      actualizado.nombre.toLocaleLowerCase('es') !==
        actual.nombre.toLocaleLowerCase('es') &&
      (await this.materialRepo.existePorNombre(actualizado.nombre, id))
    ) {
      throw new DomainError('Ya existe un material con ese nombre.', 409);
    }

    const guardado = await this.materialRepo.actualizar(id, {
      nombre: actualizado.nombre,
      puntosPorKilo: actualizado.puntosPorKilo,
    });
    if (!guardado) {
      throw new DomainError('Material no encontrado.', 404);
    }

    return guardado.aPublico();
  }
}
