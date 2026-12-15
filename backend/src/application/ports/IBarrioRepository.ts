/** Puerto de consulta de barrios. Solo lo que la capa de aplicación necesita hoy. */
export interface IBarrioRepository {
  existeActivo(id: number): Promise<boolean>;
}
