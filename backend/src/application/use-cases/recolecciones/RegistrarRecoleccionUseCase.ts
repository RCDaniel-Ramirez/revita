import { DomainError } from '../../../domain/errors/DomainError';
import { IUsuarioRepository } from '../../ports/IUsuarioRepository';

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

const PESO_MAXIMO_KG = 10000;

/**
 * Caso de uso crítico: registrar la recolección y acreditar puntos (RF13, RF14).
 *
 * Por qué está separado del repositorio: la validación de entrada vive aquí y
 * el repositorio solo garantiza atomicidad. Así el caso de uso se prueba con un
 * mock (RNF11) sin levantar PostgreSQL.
 *
 * Se revalida el gestor contra la base y no solo contra el token: un cambio de
 * rol o una desactivación tardan hasta 15 minutos en reflejarse en el access
 * token (es stateless), y nadie debe poder recoger después de ser desactivado.
 */
export class RegistrarRecoleccionUseCase {
  constructor(
    private readonly usuarioRepo: IUsuarioRepository,
    private readonly recoleccionRepo: IRecoleccionRepository,
  ) {}

  async execute(input: RegistrarRecoleccionInput): Promise<RegistrarRecoleccionOutput> {
    const gestor = await this.usuarioRepo.buscarPorId(input.gestorId);
    if (!gestor) {
      throw new DomainError('Gestor no encontrado.', 404);
    }
    if (!gestor.estaActivo()) {
      throw new DomainError('La cuenta del gestor está desactivada.', 403);
    }
    if (gestor.rol !== 'GESTOR') {
      throw new DomainError('Solo un gestor puede registrar recolecciones.', 403);
    }

    if (!Number.isFinite(input.pesoKg) || input.pesoKg <= 0 || input.pesoKg > PESO_MAXIMO_KG) {
      throw new DomainError('El peso registrado debe ser un valor positivo válido.', 400);
    }

    // peso_kg es DECIMAL(8,2): se rechaza cualquier precisión que la BD truncaría
    // en silencio, porque alteraría los puntos calculados (RF14).
    const centavos = Math.round(input.pesoKg * 100);
    if (Math.abs(centavos - input.pesoKg * 100) > 1e-6) {
      throw new DomainError('El peso admite como máximo dos decimales.', 400);
    }
    const pesoKg = centavos / 100;

    return this.recoleccionRepo.ejecutarRecoleccionAtomica({
      reporteId: input.reporteId,
      gestorId: gestor.id,
      pesoKg,
    });
  }
}
