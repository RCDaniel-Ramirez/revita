/** Contratos del repositorio de recolecciones (RF13, RF14). */

export interface RegistrarRecoleccionInput {
  reporteId: string;
  gestorId: string;
  pesoKg: number;
}

export interface RegistrarRecoleccionOutput {
  recoleccionId: string;
  puntosGenerados: number;
}

export interface IRecoleccionRepository {
  ejecutarRecoleccionAtomica(
    input: RegistrarRecoleccionInput,
  ): Promise<RegistrarRecoleccionOutput>;
}
