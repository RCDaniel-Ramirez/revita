import { DomainError } from '../errors/DomainError';

export interface BarrioProps {
  id: number;
  nombre: string;
  activo: boolean;
}

export interface DatosNuevoBarrio {
  id: number;
  nombre: string;
  activo?: boolean;
}

export interface BarrioPublico {
  id: number;
  nombre: string;
  activo: boolean;
}

const NOMBRE_MAXIMO = 100;

/**
 * Entidad Barrio (RF19).
 *
 * Un barrio no se borra: se desactiva para conservar usuarios, reportes y
 * recolecciones históricas que lo referencian. El nombre es único en el
 * catálogo (lo garantiza la BD) y se valida que venga con contenido.
 */
export class Barrio {
  readonly id: number;
  readonly nombre: string;
  readonly activo: boolean;

  private constructor(props: BarrioProps) {
    this.id = props.id;
    this.nombre = props.nombre;
    this.activo = props.activo;
  }

  static crear(datos: DatosNuevoBarrio): Barrio {
    return new Barrio({
      id: datos.id,
      nombre: Barrio.validarNombre(datos.nombre),
      activo: datos.activo ?? true,
    });
  }

  static rehidratar(props: BarrioProps): Barrio {
    return new Barrio(props);
  }

  actualizar(datos: { nombre?: string }): Barrio {
    return new Barrio({
      id: this.id,
      nombre:
        datos.nombre === undefined ? this.nombre : Barrio.validarNombre(datos.nombre),
      activo: this.activo,
    });
  }

  cambiarEstado(activo: boolean): Barrio {
    return new Barrio({ id: this.id, nombre: this.nombre, activo });
  }

  estaActivo(): boolean {
    return this.activo;
  }

  aPublico(): BarrioPublico {
    return { id: this.id, nombre: this.nombre, activo: this.activo };
  }

  private static validarNombre(valor: string): string {
    const nombre = valor?.trim() ?? '';
    if (!nombre) {
      throw new DomainError('El nombre del barrio es obligatorio.', 400);
    }
    if (nombre.length > NOMBRE_MAXIMO) {
      throw new DomainError(
        `El nombre del barrio no puede superar ${NOMBRE_MAXIMO} caracteres.`,
        400,
      );
    }
    return nombre;
  }
}
