/** Puerto de consulta de materiales. Solo lo que la capa de aplicación necesita hoy. */
export interface IMaterialRepository {
  existeActivo(id: number): Promise<boolean>;
}
