import { DomainError } from '../../../domain/errors/DomainError';
import {
  CanjearRecompensaOutput,
  ICanjeRepository,
} from '../../ports/ICanjeRepository';

export interface CanjearRecompensaInput {
  ciudadanoId: string;
  recompensaId: number;
}

/**
 * RF16: el ciudadano canjea una recompensa activa si le alcanza el saldo.
 *
 * La validación de saldo y el descuento viven en el repositorio porque deben
 * ocurrir dentro de la misma transacción: si se validara aquí, dos canjes
 * simultáneos podrían pasar el chequeo y dejar el saldo negativo (RNF10).
 */
export class CanjearRecompensaUseCase {
  constructor(private readonly canjeRepo: ICanjeRepository) {}

  async execute(input: CanjearRecompensaInput): Promise<CanjearRecompensaOutput> {
    if (!Number.isInteger(input.recompensaId) || input.recompensaId <= 0) {
      throw new DomainError('Debe indicar una recompensa válida.', 400);
    }

    return this.canjeRepo.ejecutarCanjeAtomico({
      ciudadanoId: input.ciudadanoId,
      recompensaId: input.recompensaId,
    });
  }
}
