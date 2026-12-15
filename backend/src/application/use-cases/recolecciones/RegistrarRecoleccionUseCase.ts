import { DomainError } from '../../../domain/errors/DomainError';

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

/**
 * Caso de uso crítico: registrar la recolección y acreditar puntos (RF13, RF14).
 *
 * Por qué está separado del repositorio: la validación de entrada vive aquí y
 * el repositorio solo garantiza atomicidad. Así el caso de uso se prueba con un
 * mock (RNF11) sin levantar PostgreSQL.
 */
export class RegistrarRecoleccionUseCase {
  constructor(private readonly recoleccionRepo: IRecoleccionRepository) {}

  async execute(input: RegistrarRecoleccionInput): Promise<RegistrarRecoleccionOutput> {
    if (!Number.isFinite(input.pesoKg) || input.pesoKg <= 0 || input.pesoKg > 10000) {
      throw new DomainError('El peso registrado debe ser un valor positivo válido.', 400);
    }

    return this.recoleccionRepo.ejecutarRecoleccionAtomica(input);
  }
}
