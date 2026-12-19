import { Recompensa, RecompensaPublica } from '../../../domain/entities/Recompensa';
import { DomainError } from '../../../domain/errors/DomainError';
import { IRecompensaRepository } from '../../ports/IRecompensaRepository';

export interface CrearRecompensaInput {
  nombre: string;
  descripcion?: string | null;
  costoPuntos: number;
}

/**
 * RF17: el administrador crea una recompensa con su costo en puntos.
 * El nombre es único en el catálogo para que el ciudadano no vea duplicados.
 */
export class CrearRecompensaUseCase {
  constructor(private readonly recompensaRepo: IRecompensaRepository) {}

  async execute(input: CrearRecompensaInput): Promise<RecompensaPublica> {
    // id 0 es solo para validar invariantes; el id real lo asigna la BD.
    const validada = Recompensa.crear({
      id: 0,
      nombre: input.nombre,
      descripcion: input.descripcion ?? null,
      costoPuntos: input.costoPuntos,
    });

    if (await this.recompensaRepo.existePorNombre(validada.nombre)) {
      throw new DomainError('Ya existe una recompensa con ese nombre.', 409);
    }

    const creada = await this.recompensaRepo.crear({
      nombre: validada.nombre,
      descripcion: validada.descripcion,
      costoPuntos: validada.costoPuntos,
    });

    return creada.aPublico();
  }
}
