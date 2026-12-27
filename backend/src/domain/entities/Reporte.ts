import { DomainError } from '../errors/DomainError';

export type EstadoReporte = 'PENDIENTE' | 'RECOGIDO' | 'CANCELADO';

export interface ReporteProps {
  id: string;
  ciudadanoId: string;
  materialId: number;
  barrioId: number;
  descripcion: string | null;
  direccion: string | null;
  fotoUrl: string | null;
  latitud: number | null;
  longitud: number | null;
  estado: EstadoReporte;
  fechaCreacion: Date;
}

export interface DatosNuevoReporte {
  id: string;
  ciudadanoId: string;
  materialId: number;
  barrioId: number;
  descripcion?: string | null;
  direccion?: string | null;
  fotoUrl?: string | null;
  latitud?: number | null;
  longitud?: number | null;
  fechaCreacion?: Date;
}

export interface ReportePublico {
  id: string;
  ciudadanoId: string;
  materialId: number;
  barrioId: number;
  descripcion: string | null;
  direccion: string | null;
  fotoUrl: string | null;
  latitud: number | null;
  longitud: number | null;
  estado: EstadoReporte;
  fechaCreacion: Date;
}

/**
 * Entidad Reporte (núcleo puro).
 *
 * Invariantes:
 *  - Nace siempre en estado PENDIENTE (RF08).
 *  - La foto es opcional; cuando existe, su URL la genera el servidor (RNF14).
 *  - Latitud y longitud van juntas o no van; fuera de rango se rechaza (RF09).
 *  - Solo un reporte PENDIENTE puede cancelarse (RF10).
 */
export class Reporte {
  readonly id: string;
  readonly ciudadanoId: string;
  readonly materialId: number;
  readonly barrioId: number;
  readonly descripcion: string | null;
  readonly direccion: string | null;
  readonly fotoUrl: string | null;
  readonly latitud: number | null;
  readonly longitud: number | null;
  readonly estado: EstadoReporte;
  readonly fechaCreacion: Date;

  private constructor(props: ReporteProps) {
    this.id = props.id;
    this.ciudadanoId = props.ciudadanoId;
    this.materialId = props.materialId;
    this.barrioId = props.barrioId;
    this.descripcion = props.descripcion;
    this.direccion = props.direccion ?? null;
    this.fotoUrl = props.fotoUrl ?? null;
    this.latitud = props.latitud;
    this.longitud = props.longitud;
    this.estado = props.estado;
    this.fechaCreacion = props.fechaCreacion;
  }

  static crear(datos: DatosNuevoReporte): Reporte {
    const fotoUrl = datos.fotoUrl?.trim() ? datos.fotoUrl.trim() : null;
    if (!Number.isInteger(datos.materialId) || datos.materialId <= 0) {
      throw new DomainError('Debe indicar un material válido.', 400);
    }
    if (!Number.isInteger(datos.barrioId) || datos.barrioId <= 0) {
      throw new DomainError('Debe indicar un barrio válido.', 400);
    }

    const descripcion = datos.descripcion?.trim() ? datos.descripcion.trim() : null;
    if (descripcion && descripcion.length > 500) {
      throw new DomainError('La descripción no puede superar 500 caracteres.', 400);
    }

    const direccion = datos.direccion?.trim() ? datos.direccion.trim() : null;
    if (direccion && direccion.length > 200) {
      throw new DomainError('La dirección no puede superar 200 caracteres.', 400);
    }

    const latitud = datos.latitud ?? null;
    const longitud = datos.longitud ?? null;
    if ((latitud === null) !== (longitud === null)) {
      throw new DomainError('La ubicación debe incluir latitud y longitud juntas.', 400);
    }
    if (latitud !== null && (!Number.isFinite(latitud) || latitud < -90 || latitud > 90)) {
      throw new DomainError('La latitud debe estar entre -90 y 90.', 400);
    }
    if (longitud !== null && (!Number.isFinite(longitud) || longitud < -180 || longitud > 180)) {
      throw new DomainError('La longitud debe estar entre -180 y 180.', 400);
    }

    return new Reporte({
      id: datos.id,
      ciudadanoId: datos.ciudadanoId,
      materialId: datos.materialId,
      barrioId: datos.barrioId,
      descripcion,
      direccion,
      fotoUrl,
      latitud,
      longitud,
      estado: 'PENDIENTE',
      fechaCreacion: datos.fechaCreacion ?? new Date(),
    });
  }

  static rehidratar(props: ReporteProps): Reporte {
    return new Reporte(props);
  }

  estaPendiente(): boolean {
    return this.estado === 'PENDIENTE';
  }

  aPublico(): ReportePublico {
    return {
      id: this.id,
      ciudadanoId: this.ciudadanoId,
      materialId: this.materialId,
      barrioId: this.barrioId,
      descripcion: this.descripcion,
      direccion: this.direccion,
      fotoUrl: this.fotoUrl,
      latitud: this.latitud,
      longitud: this.longitud,
      estado: this.estado,
      fechaCreacion: this.fechaCreacion,
    };
  }
}
