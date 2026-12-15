/**
 * Caso de uso: canje de puntos por una recompensa (RF16).
 *
 * ESQUELETO (TODO). Reglas que debe garantizar al implementarse:
 *  1. La recompensa existe y está activa (RF17).
 *  2. El saldo del ciudadano es >= costo_puntos (RF16).
 *  3. El descuento y el movimiento tipo CANJEADO ocurren en UNA transacción (RNF10).
 *  4. El saldo nunca queda negativo (CHECK en BD + validación en dominio).
 *
 * El repositorio se define aquí como puerto para poder probar con mocks (RNF11).
 */

export interface CanjearRecompensaInput {
  ciudadanoId: string;
  recompensaId: number;
}

export interface CanjearRecompensaOutput {
  movimientoId: string;
  puntosDescontados: number;
  saldoRestante: number;
}

export interface ICanjeRepository {
  ejecutarCanjeAtomico(input: CanjearRecompensaInput): Promise<CanjearRecompensaOutput>;
}

export class CanjearRecompensaUseCase {
  constructor(private readonly canjeRepo: ICanjeRepository) {}

  async execute(input: CanjearRecompensaInput): Promise<CanjearRecompensaOutput> {
    // TODO: validaciones de entrada con el dominio antes de delegar.
    return this.canjeRepo.ejecutarCanjeAtomico(input);
  }
}
