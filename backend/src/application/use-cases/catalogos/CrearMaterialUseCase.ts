import {
  Material,
  MaterialPublico,
} from '../../../domain/entities/Material';
import { DomainError } from '../../../domain/errors/DomainError';
import { ICatalogoMaterialesRepository } from '../../ports/IMaterialRepository';

export interface CrearMaterialInput {
  nombre: string;
  puntosPorKilo: number;
}

/** RF19: el administrador crea un material activo con su tarifa de puntos por kilo. */
export class CrearMaterialUseCase {
  constructor(private readonly materialRepo: ICatalogoMaterialesRepository) {}

  async execute(input: CrearMaterialInput): Promise<MaterialPublico> {
    // id 0 es solo para validar invariantes; el id real lo asigna la BD.
    const validado = Material.crear({
      id: 0,
      nombre: input.nombre,
      puntosPorKilo: input.puntosPorKilo,
    });

    if (await this.materialRepo.existePorNombre(validado.nombre)) {
      throw new DomainError('Ya existe un material con ese nombre.', 409);
    }

    const creado = await this.materialRepo.crear({
      nombre: validado.nombre,
      puntosPorKilo: validado.puntosPorKilo,
    });

    return creado.aPublico();
  }
}
