export interface CanjearRecompensaInput {
  ciudadanoId: string;
  recompensaId: number;
}

export interface CanjearRecompensaOutput {
  movimientoId: string;
  puntosDescontados: number;
  saldoRestante: number;
}

/**
 * Puerto del canje atómico (RF16, RNF10).
 *
 * El adaptador debe verificar y descontar dentro de UNA transacción, porque
 * dos canjes simultáneos podrían pasar la validación de saldo a la vez.
 */
export interface ICanjeRepository {
  ejecutarCanjeAtomico(input: CanjearRecompensaInput): Promise<CanjearRecompensaOutput>;
}
