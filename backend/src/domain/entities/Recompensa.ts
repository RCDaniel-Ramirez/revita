import { DomainError } from '../errors/DomainError';

export interface RecompensaProps {
  id: number;
  nombre: string;
  descripcion: string | null;
  costoPuntos: number;
  activo: boolean;
}

export interface DatosNuevaRecompensa {
  id: number;
  nombre: string;
  descripcion?: string | null;
  costoPuntos: number;
  activo?: boolean;
}

export interface DatosActualizacionRecompensa {
  nombre?: string;
  descripcion?: string | null;
  costoPuntos?: number;
}

export interface RecompensaPublica {
  id: number;
  nombre: string;
  descripcion: string | null;
  costoPuntos: number;
  activo: boolean;
}

const NOMBRE_MAXIMO = 120;
const DESCRIPCION_MAXIMA = 500;
const COSTO_MAXIMO = 1_000_000;

/**
 * Entidad Recompensa (RF16, RF17).
 *
 * Invariantes:
 *  - El nombre es obligatorio y único en el catálogo (la unicidad la garantiza
 *    la BD; aquí se valida que venga con contenido).
 *  - El costo siempre es un entero positivo: no existen recompensas gratis ni
 *    con costo fraccionario.
 *  - Desactivar una recompensa no la borra: los canjes históricos siguen
 *    apuntando a ella.
 */
export class Recompensa {
  readonly id: number;
  readonly nombre: string;
  readonly descripcion: string | null;
  readonly costoPuntos: number;
  readonly activo: boolean;

  private constructor(props: RecompensaProps) {
    this.id = props.id;
    this.nombre = props.nombre;
    this.descripcion = props.descripcion;
    this.costoPuntos = props.costoPuntos;
    this.activo = props.activo;
  }

  static crear(datos: DatosNuevaRecompensa): Recompensa {
    return new Recompensa({
      id: datos.id,
      nombre: Recompensa.validarNombre(datos.nombre),
      descripcion: Recompensa.validarDescripcion(datos.descripcion),
      costoPuntos: Recompensa.validarCosto(datos.costoPuntos),
      activo: datos.activo ?? true,
    });
  }

  static rehidratar(props: RecompensaProps): Recompensa {
    return new Recompensa(props);
  }

  actualizar(datos: DatosActualizacionRecompensa): Recompensa {
    return new Recompensa({
      id: this.id,
      nombre:
        datos.nombre === undefined ? this.nombre : Recompensa.validarNombre(datos.nombre),
      descripcion:
        datos.descripcion === undefined
          ? this.descripcion
          : Recompensa.validarDescripcion(datos.descripcion),
      costoPuntos:
        datos.costoPuntos === undefined
          ? this.costoPuntos
          : Recompensa.validarCosto(datos.costoPuntos),
      activo: this.activo,
    });
  }

  cambiarEstado(activo: boolean): Recompensa {
    return new Recompensa({
      id: this.id,
      nombre: this.nombre,
      descripcion: this.descripcion,
      costoPuntos: this.costoPuntos,
      activo,
    });
  }

  estaActiva(): boolean {
    return this.activo;
  }

  aPublico(): RecompensaPublica {
    return {
      id: this.id,
      nombre: this.nombre,
      descripcion: this.descripcion,
      costoPuntos: this.costoPuntos,
      activo: this.activo,
    };
  }

  private static validarNombre(valor: string): string {
    const nombre = valor?.trim() ?? '';
    if (!nombre) {
      throw new DomainError('El nombre de la recompensa es obligatorio.', 400);
    }
    if (nombre.length > NOMBRE_MAXIMO) {
      throw new DomainError(
        `El nombre de la recompensa no puede superar ${NOMBRE_MAXIMO} caracteres.`,
        400,
      );
    }
    return nombre;
  }

  private static validarDescripcion(valor: string | null | undefined): string | null {
    const descripcion = valor?.trim() ? valor.trim() : null;
    if (descripcion && descripcion.length > DESCRIPCION_MAXIMA) {
      throw new DomainError(
        `La descripción no puede superar ${DESCRIPCION_MAXIMA} caracteres.`,
        400,
      );
    }
    return descripcion;
  }

  private static validarCosto(valor: number): number {
    if (!Number.isInteger(valor) || valor <= 0 || valor > COSTO_MAXIMO) {
      throw new DomainError(
        'El costo en puntos debe ser un entero positivo válido.',
        400,
      );
    }
    return valor;
  }
}
