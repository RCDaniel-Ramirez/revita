import { DomainError } from '../errors/DomainError';

/** Roles del sistema. Coincide con el enum RolUsuario de Prisma por contrato, sin depender de él. */
export type Rol = 'CIUDADANO' | 'GESTOR' | 'ADMIN';

export interface UsuarioProps {
  id: string;
  nombre: string;
  correo: string;
  telefono: string;
  passwordHash: string;
  rol: Rol;
  barrioId: number | null;
  saldoPuntos: number;
  activo: boolean;
  aceptaDatos: boolean;
  fechaAceptacionDatos: Date;
  fechaRegistro: Date;
}

/** Datos mínimos para dar de alta a un ciudadano desde el registro público (RF01). */
export interface DatosNuevoCiudadano {
  id: string;
  nombre: string;
  correo: string;
  telefono: string;
  passwordHash: string;
  barrioId: number;
  fechaRegistro?: Date;
}

/** Proyección sin datos sensibles (nunca expone passwordHash). */
export interface UsuarioPublico {
  id: string;
  nombre: string;
  correo: string;
  telefono: string;
  rol: Rol;
  barrioId: number | null;
  saldoPuntos: number;
  activo: boolean;
  fechaRegistro: Date;
}

const PATRON_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const normalizarCorreo = (correo: string): string => correo.trim().toLowerCase();

/**
 * Entidad de dominio Usuario (núcleo puro, sin Prisma ni Express).
 *
 * Invariantes que protege:
 *  - El registro público SIEMPRE crea rol CIUDADANO (RF01): no hay forma de
 *    pedir otro rol a través de `crearCiudadano`.
 *  - El saldo de puntos nunca es negativo (RF16, RNF10).
 *  - La aceptación de tratamiento de datos es obligatoria (RNF12).
 */
export class Usuario {
  readonly id: string;
  readonly nombre: string;
  readonly correo: string;
  readonly telefono: string;
  readonly passwordHash: string;
  readonly rol: Rol;
  readonly barrioId: number | null;
  readonly saldoPuntos: number;
  readonly activo: boolean;
  readonly aceptaDatos: boolean;
  readonly fechaAceptacionDatos: Date;
  readonly fechaRegistro: Date;

  private constructor(props: UsuarioProps) {
    this.id = props.id;
    this.nombre = props.nombre;
    this.correo = props.correo;
    this.telefono = props.telefono;
    this.passwordHash = props.passwordHash;
    this.rol = props.rol;
    this.barrioId = props.barrioId;
    this.saldoPuntos = props.saldoPuntos;
    this.activo = props.activo;
    this.aceptaDatos = props.aceptaDatos;
    this.fechaAceptacionDatos = props.fechaAceptacionDatos;
    this.fechaRegistro = props.fechaRegistro;
  }

  static crearCiudadano(datos: DatosNuevoCiudadano): Usuario {
    const correo = normalizarCorreo(datos.correo);
    const nombre = datos.nombre.trim();
    const telefono = datos.telefono.trim();

    if (nombre.length < 2) {
      throw new DomainError('El nombre debe tener al menos 2 caracteres.', 400);
    }
    if (!PATRON_CORREO.test(correo)) {
      throw new DomainError('El correo no tiene un formato válido.', 400);
    }
    if (!datos.passwordHash) {
      throw new DomainError('La contraseña es obligatoria.', 400);
    }
    if (!Number.isInteger(datos.barrioId) || datos.barrioId <= 0) {
      throw new DomainError('Debe indicar un barrio válido.', 400);
    }

    const ahora = datos.fechaRegistro ?? new Date();

    return new Usuario({
      id: datos.id,
      nombre,
      correo,
      telefono,
      passwordHash: datos.passwordHash,
      rol: 'CIUDADANO',
      barrioId: datos.barrioId,
      saldoPuntos: 0,
      activo: true,
      aceptaDatos: true,
      fechaAceptacionDatos: ahora,
      fechaRegistro: ahora,
    });
  }

  /** Reconstruye la entidad desde persistencia validando sus invariantes. */
  static rehidratar(props: UsuarioProps): Usuario {
    if (props.saldoPuntos < 0) {
      throw new DomainError('El saldo de puntos no puede ser negativo.', 400);
    }
    return new Usuario({ ...props, correo: normalizarCorreo(props.correo) });
  }

  estaActivo(): boolean {
    return this.activo;
  }

  aPublico(): UsuarioPublico {
    return {
      id: this.id,
      nombre: this.nombre,
      correo: this.correo,
      telefono: this.telefono,
      rol: this.rol,
      barrioId: this.barrioId,
      saldoPuntos: this.saldoPuntos,
      activo: this.activo,
      fechaRegistro: this.fechaRegistro,
    };
  }
}
