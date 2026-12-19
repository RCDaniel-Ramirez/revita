import { Paginacion } from './paginacion';

export type TipoMovimiento = 'GANADO' | 'CANJEADO';

/**
 * Movimiento del ledger con su motivo ya resuelto (RF15):
 *  - GANADO: material y kilos de la recolección.
 *  - CANJEADO: nombre de la recompensa.
 * Así el cliente muestra el historial sin consultas adicionales.
 */
export interface MovimientoPuntosPublico {
  id: string;
  tipo: TipoMovimiento;
  puntos: number;
  fecha: Date;
  recoleccionId: string | null;
  recompensaId: number | null;
  materialNombre: string | null;
  pesoKg: number | null;
  recompensaNombre: string | null;
}

export interface FiltrosMovimientos {
  tipo?: TipoMovimiento;
}

export interface ListadoMovimientos {
  items: MovimientoPuntosPublico[];
  total: number;
}

/** Puerto de lectura del ledger de puntos (RF15). */
export interface IPuntosRepository {
  /** null si el usuario no existe. */
  obtenerSaldo(ciudadanoId: string): Promise<number | null>;
  listarMovimientos(
    ciudadanoId: string,
    filtros: FiltrosMovimientos,
    paginacion: Paginacion,
  ): Promise<ListadoMovimientos>;
}
