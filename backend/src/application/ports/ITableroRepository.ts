/** Fila de la vista SQL v_tablero_publico (RF18, RNF03). */
export interface FilaTablero {
  barrioId: number;
  barrio: string;
  materialId: number;
  material: string;
  totalRecolecciones: number;
  totalKilos: number;
}

/**
 * Puerto de lectura del tablero público.
 * Se lee de la vista v_tablero_publico y no de las tablas: la agregación pesada
 * (JOIN + SUM + GROUP BY) queda resuelta en la base (RNF03).
 */
export interface ITableroRepository {
  obtenerFilas(): Promise<FilaTablero[]>;
}
