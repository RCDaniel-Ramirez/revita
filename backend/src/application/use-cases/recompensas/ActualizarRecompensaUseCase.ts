import { RecompensaPublica } from '../../../domain/entities/Recompensa';
import { DomainError } from '../../../domain/errors/DomainError';
import {
  ActualizarRecompensaData,
  IRecompensaRepository,
} from '../../ports/IRecompensaRepository';

export interface ActualizarRecompensaInput extends ActualizarRecompensaData {
  id: number;
}

/**
 * RF17: el administrador edita nombre, descripción o costo.
 *
 * Se permite cambiar el costo aunque ya existan canjes: el movimiento del
 * ledger guarda los puntos efectivamente descontados, así que el historial no
 * se altera. El nombre sigue siendo único.
 */
export class ActualizarRecompensaUseCase {
  constructor(private readonly recompensaRepo: IRecompensaRepository) {}

  async execute(input: ActualizarRecompensaInput): Promise<RecompensaPublica> {
    const { id, nombre, descripcion, costoPuntos } = input;

    if (nombre === undefined && descripcion === undefined && costoPuntos === undefined) {
      throw new DomainError(
        'Debe indicar al menos un campo para actualizar la recompensa.',
        400,
      );
    }

    const actual = await this.recompensaRepo.buscarPorId(id);
    if (!actual) {
      throw new DomainError('Recompensa no encontrada.', 404);
    }

    const actualizada = actual.actualizar({ nombre, descripcion, costoPuntos });

    if (
      actualizada.nombre.toLocaleLowerCase('es') !== actual.nombre.toLocaleLowerCase('es') &&
      (await this.recompensaRepo.existePorNombre(actualizada.nombre, id))
    ) {
      throw new DomainError('Ya existe una recompensa con ese nombre.', 409);
    }

    const guardada = await this.recompensaRepo.actualizar(id, {
      nombre: actualizada.nombre,
      descripcion: actualizada.descripcion,
      costoPuntos: actualizada.costoPuntos,
    });
    if (!guardada) {
      throw new DomainError('Recompensa no encontrada.', 404);
    }

    return guardada.aPublico();
  }
}
