import { DomainError } from '../errors/DomainError';

export interface MaterialProps {
  id: number;
  nombre: string;
  puntosPorKilo: number;
  activo: boolean;
}

export interface DatosNuevoMaterial {
  id: number;
  nombre: string;
  puntosPorKilo: number;
  activo?: boolean;
}

export interface MaterialPublico {
  id: number;
  nombre: string;
  puntosPorKilo: number;
  activo: boolean;
}

const NOMBRE_MAXIMO = 80;
const PUNTOS_MAXIMOS = 1_000_000;

/**
 * Entidad Material (RF14, RF19).
 *
 * Invariantes:
 *  - Nombre obligatorio y único en el catálogo.
 *  - puntosPorKilo es un entero positivo: es la tarifa con la que se calculan
 *    los puntos de las recolecciones futuras (RF14).
 *  - Cambiar puntosPorKilo no altera recolecciones pasadas: cada una guardó sus
 *    propios puntosGenerados. Desactivar no borra (hay reportes que lo usan).
 */
export class Material {
  readonly id: number;
  readonly nombre: string;
  readonly puntosPorKilo: number;
  readonly activo: boolean;

  private constructor(props: MaterialProps) {
    this.id = props.id;
    this.nombre = props.nombre;
    this.puntosPorKilo = props.puntosPorKilo;
    this.activo = props.activo;
  }

  static crear(datos: DatosNuevoMaterial): Material {
    return new Material({
      id: datos.id,
      nombre: Material.validarNombre(datos.nombre),
      puntosPorKilo: Material.validarPuntos(datos.puntosPorKilo),
      activo: datos.activo ?? true,
    });
  }

  static rehidratar(props: MaterialProps): Material {
    return new Material(props);
  }

  actualizar(datos: { nombre?: string; puntosPorKilo?: number }): Material {
    return new Material({
      id: this.id,
      nombre:
        datos.nombre === undefined
          ? this.nombre
          : Material.validarNombre(datos.nombre),
      puntosPorKilo:
        datos.puntosPorKilo === undefined
          ? this.puntosPorKilo
          : Material.validarPuntos(datos.puntosPorKilo),
      activo: this.activo,
    });
  }

  cambiarEstado(activo: boolean): Material {
    return new Material({
      id: this.id,
      nombre: this.nombre,
      puntosPorKilo: this.puntosPorKilo,
      activo,
    });
  }

  estaActivo(): boolean {
    return this.activo;
  }

  aPublico(): MaterialPublico {
    return {
      id: this.id,
      nombre: this.nombre,
      puntosPorKilo: this.puntosPorKilo,
      activo: this.activo,
    };
  }

  private static validarNombre(valor: string): string {
    const nombre = valor?.trim() ?? '';
    if (!nombre) {
      throw new DomainError('El nombre del material es obligatorio.', 400);
    }
    if (nombre.length > NOMBRE_MAXIMO) {
      throw new DomainError(
        `El nombre del material no puede superar ${NOMBRE_MAXIMO} caracteres.`,
        400,
      );
    }
    return nombre;
  }

  private static validarPuntos(valor: number): number {
    if (!Number.isInteger(valor) || valor <= 0 || valor > PUNTOS_MAXIMOS) {
      throw new DomainError(
        'Los puntos por kilo deben ser un entero positivo válido.',
        400,
      );
    }
    return valor;
  }
}
