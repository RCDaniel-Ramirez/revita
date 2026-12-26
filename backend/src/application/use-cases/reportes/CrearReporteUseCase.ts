import crypto from 'crypto';
import { Reporte, ReportePublico } from '../../../domain/entities/Reporte';
import { DomainError } from '../../../domain/errors/DomainError';
import { IMaterialRepository } from '../../ports/IMaterialRepository';
import { IReporteRepository } from '../../ports/IReporteRepository';
import { IUsuarioRepository } from '../../ports/IUsuarioRepository';

export interface CrearReporteInput {
  ciudadanoId: string;
  materialId: number;
  descripcion?: string | null;
  direccion?: string | null;
  fotoUrl?: string | null;
  latitud?: number | null;
  longitud?: number | null;
}

/**
 * RF08, RF09: el ciudadano crea un reporte con material, ubicación y foto opcional.
 *
 * Decisiones:
 *  - El barrio se toma del perfil del ciudadano, no del cliente: evita reportar
 *    a nombre de otro barrio y mantiene coherencia con el tablero público.
 *  - La fotoUrl la genera el middleware de subida cuando llega un archivo; si
 *    no hay foto, el reporte se guarda con fotoUrl null.
 *  - El material debe estar activo (RF19): un material desactivado no se reporta.
 */
export class CrearReporteUseCase {
  constructor(
    private readonly usuarioRepo: IUsuarioRepository,
    private readonly materialRepo: IMaterialRepository,
    private readonly reporteRepo: IReporteRepository,
  ) {}

  async execute(input: CrearReporteInput): Promise<ReportePublico> {
    const usuario = await this.usuarioRepo.buscarPorId(input.ciudadanoId);
    if (!usuario || !usuario.estaActivo()) {
      throw new DomainError('Usuario no encontrado.', 404);
    }

    if (usuario.barrioId === null) {
      throw new DomainError(
        'El usuario no tiene un barrio asignado y no puede crear reportes.',
        400,
      );
    }

    if (!(await this.materialRepo.existeActivo(input.materialId))) {
      throw new DomainError('El material seleccionado no existe o está inactivo.', 400);
    }

    const reporte = Reporte.crear({
      id: crypto.randomUUID(),
      ciudadanoId: usuario.id,
      materialId: input.materialId,
      barrioId: usuario.barrioId,
      descripcion: input.descripcion ?? null,
      direccion: input.direccion ?? null,
      fotoUrl: input.fotoUrl ?? null,
      latitud: input.latitud ?? null,
      longitud: input.longitud ?? null,
    });

    const creado = await this.reporteRepo.crear({
      id: reporte.id,
      ciudadanoId: reporte.ciudadanoId,
      materialId: reporte.materialId,
      barrioId: reporte.barrioId,
      descripcion: reporte.descripcion,
      direccion: reporte.direccion,
      fotoUrl: reporte.fotoUrl,
      latitud: reporte.latitud,
      longitud: reporte.longitud,
    });

    return creado.aPublico();
  }
}
