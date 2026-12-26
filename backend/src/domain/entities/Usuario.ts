import { DomainError } from '../errors/DomainError';

/** Roles del sistema. Coincide con el enum RolUsuario de Prisma por contrato, sin depender de él. */
export type Rol = 'CIUDADANO' | 'GESTOR' | 'ADMIN';

/** Roles que un administrador puede asignar al crear una cuenta interna (RF05). */
export type RolInterno = 'GESTOR' | 'ADMIN';

export interface UsuarioProps {
  id: string;
  nombre: string;
  correo: string;
  telefono: string;
  passwordHash: string;
  rol: Rol;
  barrioId: number | null;
  ciudad: string | null;
  direccion: string | null;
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
  ciudad?: string | null;
  direccion?: string | null;
  fechaRegistro?: Date;
}

/** Datos para que un administrador cree un gestor o administrador (RF05). */
export interface DatosNuevoUsuarioInterno {
  id: string;
  nombre: string;
  correo: string;
  telefono: string;
  passwordHash: string;
  rol: RolInterno;
  barrioId?: number | null;
  ciudad?: string | null;
  direccion?: string | null;
  fechaRegistro?: Date;
}

/** Campos que el propio usuario puede modificar (RF04). */
export interface DatosActualizacionPerfil {
  nombre?: string;
  telefono?: string;
  barrioId?: number;
  ciudad?: string | null;
  direccion?: string | null;
  passwordHash?: string;
}

/** Proyección sin datos sensibles (nunca expone passwordHash). */
export interface UsuarioPublico {
  id: string;
  nombre: string;
  correo: string;
  telefono: string;
  rol: Rol;
  barrioId: number | null;
  ciudad: string | null;
  direccion: string | null;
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
 *  - Solo `crearInterno` permite GESTOR/ADMIN, y nunca CIUDADANO (RF05).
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
  readonly ciudad: string | null;
  readonly direccion: string | null;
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
    this.ciudad = props.ciudad ?? null;
    this.direccion = props.direccion ?? null;
    this.saldoPuntos = props.saldoPuntos;
    this.activo = props.activo;
    this.aceptaDatos = props.aceptaDatos;
    this.fechaAceptacionDatos = props.fechaAceptacionDatos;
    this.fechaRegistro = props.fechaRegistro;
  }

  /**
   * Normaliza un texto opcional: recorta espacios y convierte vacío en null.
   * Se usa para `ciudad` y `direccion`, que no son obligatorios.
   */
  private static normalizarOpcional(
    valor: string | null | undefined,
    campo: 'ciudad' | 'direccion',
  ): string | null {
    if (valor === undefined || valor === null) return null;
    const limpio = valor.trim();
    if (limpio === '') return null;
    if (campo === 'ciudad' && limpio.length > 120) {
      throw new DomainError('La ciudad no puede superar 120 caracteres.', 400);
    }
    if (campo === 'direccion' && limpio.length > 200) {
      throw new DomainError('La dirección no puede superar 200 caracteres.', 400);
    }
    return limpio;
  }

  private static validarNombre(valor: string): string {
    const nombre = valor.trim();
    if (nombre.length < 2) {
      throw new DomainError('El nombre debe tener al menos 2 caracteres.', 400);
    }
    if (nombre.length > 120) {
      throw new DomainError('El nombre no puede superar 120 caracteres.', 400);
    }
    return nombre;
  }

  private static validarDatosBasicos(datos: {
    nombre: string;
    correo: string;
    passwordHash: string;
  }): { nombre: string; correo: string } {
    const nombre = Usuario.validarNombre(datos.nombre);
    const correo = normalizarCorreo(datos.correo);

    if (!PATRON_CORREO.test(correo)) {
      throw new DomainError('El correo no tiene un formato válido.', 400);
    }
    if (!datos.passwordHash) {
      throw new DomainError('La contraseña es obligatoria.', 400);
    }
    return { nombre, correo };
  }

  static crearCiudadano(datos: DatosNuevoCiudadano): Usuario {
    const { nombre, correo } = Usuario.validarDatosBasicos(datos);

    if (!Number.isInteger(datos.barrioId) || datos.barrioId <= 0) {
      throw new DomainError('Debe indicar un barrio válido.', 400);
    }

    const ahora = datos.fechaRegistro ?? new Date();

    return new Usuario({
      id: datos.id,
      nombre,
      correo,
      telefono: datos.telefono.trim(),
      passwordHash: datos.passwordHash,
      rol: 'CIUDADANO',
      barrioId: datos.barrioId,
      ciudad: Usuario.normalizarOpcional(datos.ciudad, 'ciudad'),
      direccion: Usuario.normalizarOpcional(datos.direccion, 'direccion'),
      saldoPuntos: 0,
      activo: true,
      aceptaDatos: true,
      fechaAceptacionDatos: ahora,
      fechaRegistro: ahora,
    });
  }

  /**
   * Alta de cuenta interna por un administrador (RF05).
   *
   * Por qué no acepta CIUDADANO: el ciudadano solo nace del registro público,
   * que fija el rol en el servidor. Así una cuenta interna no puede "degradarse"
   * por error a un rol con menos privilegios del esperado.
   *
   * Nota sobre `aceptaDatos`: la tabla exige el consentimiento (CHECK = TRUE).
   * En cuentas internas la aceptación la asume el administrador que las crea;
   * no hay un titular ciudadano al que pedirle el consentimiento en ese flujo.
   */
  static crearInterno(datos: DatosNuevoUsuarioInterno): Usuario {
    const { nombre, correo } = Usuario.validarDatosBasicos(datos);

    if (datos.rol !== 'GESTOR' && datos.rol !== 'ADMIN') {
      throw new DomainError('El rol de una cuenta interna debe ser GESTOR o ADMIN.', 400);
    }

    if (datos.barrioId != null && (!Number.isInteger(datos.barrioId) || datos.barrioId <= 0)) {
      throw new DomainError('El barrio indicado no es válido.', 400);
    }

    const ahora = datos.fechaRegistro ?? new Date();

    return new Usuario({
      id: datos.id,
      nombre,
      correo,
      telefono: datos.telefono.trim(),
      passwordHash: datos.passwordHash,
      rol: datos.rol,
      barrioId: datos.barrioId ?? null,
      ciudad: Usuario.normalizarOpcional(datos.ciudad, 'ciudad'),
      direccion: Usuario.normalizarOpcional(datos.direccion, 'direccion'),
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
    return new Usuario({
      ...props,
      correo: normalizarCorreo(props.correo),
      ciudad: props.ciudad ?? null,
      direccion: props.direccion ?? null,
    });
  }

  estaActivo(): boolean {
    return this.activo;
  }

  /**
   * RF04: actualización del perfil propio.
   * El correo y el rol no forman parte de estos datos: son inmutables desde
   * este flujo. Devuelve una nueva instancia (la entidad es inmutable).
   */
  actualizarPerfil(datos: DatosActualizacionPerfil): Usuario {
    const nombre =
      datos.nombre === undefined ? this.nombre : Usuario.validarNombre(datos.nombre);

    const telefono =
      datos.telefono === undefined ? this.telefono : datos.telefono.trim();
    if (!telefono) {
      throw new DomainError('El teléfono es obligatorio.', 400);
    }

    let barrioId = this.barrioId;
    if (datos.barrioId !== undefined) {
      if (!Number.isInteger(datos.barrioId) || datos.barrioId <= 0) {
        throw new DomainError('Debe indicar un barrio válido.', 400);
      }
      barrioId = datos.barrioId;
    }

    const ciudad =
      datos.ciudad === undefined
        ? this.ciudad
        : Usuario.normalizarOpcional(datos.ciudad, 'ciudad');
    const direccion =
      datos.direccion === undefined
        ? this.direccion
        : Usuario.normalizarOpcional(datos.direccion, 'direccion');

    if (datos.passwordHash !== undefined && !datos.passwordHash) {
      throw new DomainError('La contraseña es obligatoria.', 400);
    }

    return new Usuario({
      id: this.id,
      nombre,
      correo: this.correo,
      telefono,
      passwordHash: datos.passwordHash ?? this.passwordHash,
      rol: this.rol,
      barrioId,
      ciudad,
      direccion,
      saldoPuntos: this.saldoPuntos,
      activo: this.activo,
      aceptaDatos: this.aceptaDatos,
      fechaAceptacionDatos: this.fechaAceptacionDatos,
      fechaRegistro: this.fechaRegistro,
    });
  }

  aPublico(): UsuarioPublico {
    return {
      id: this.id,
      nombre: this.nombre,
      correo: this.correo,
      telefono: this.telefono,
      rol: this.rol,
      barrioId: this.barrioId,
      ciudad: this.ciudad,
      direccion: this.direccion,
      saldoPuntos: this.saldoPuntos,
      activo: this.activo,
      fechaRegistro: this.fechaRegistro,
    };
  }
}
