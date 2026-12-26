/**
 * DTOs espejo del backend (contratos reales de `/api/v1`).
 * Las fechas llegan serializadas como cadenas ISO 8601 en JSON.
 */

export type Rol = 'CIUDADANO' | 'GESTOR' | 'ADMIN';
export type EstadoReporte = 'PENDIENTE' | 'RECOGIDO' | 'CANCELADO';
export type TipoMovimiento = 'GANADO' | 'CANJEADO';

export interface UsuarioPublico {
  id: string;
  nombre: string;
  correo: string;
  telefono: string;
  rol: Rol;
  barrioId: number | null;
  ciudad?: string | null;
  direccion?: string | null;
  saldoPuntos: number;
  activo: boolean;
  /** ISO 8601 */
  fechaRegistro: string;
}

export interface ReportePublico {
  id: string;
  ciudadanoId: string;
  materialId: number;
  barrioId: number;
  descripcion: string | null;
  direccion: string | null;
  /** Ruta relativa (`/uploads/...`), URL absoluta o `null` si el reporte no tiene foto. */
  fotoUrl: string | null;
  latitud: number | null;
  longitud: number | null;
  estado: EstadoReporte;
  /** ISO 8601 */
  fechaCreacion: string;
}

/** Reporte pendiente para gestión (RF11). Incluye nombres resueltos por el backend. */
export interface ReportePendiente {
  id: string;
  ciudadanoId: string;
  materialId: number;
  materialNombre: string;
  barrioId: number;
  barrioNombre: string;
  descripcion: string | null;
  direccion: string | null;
  fotoUrl: string | null;
  latitud: number | null;
  longitud: number | null;
  /** ISO 8601 */
  fechaCreacion: string;
}

export interface MovimientoPuntosPublico {
  id: string;
  tipo: TipoMovimiento;
  puntos: number;
  /** ISO 8601 */
  fecha: string;
  recoleccionId: string | null;
  recompensaId: number | null;
  materialNombre: string | null;
  pesoKg: number | null;
  recompensaNombre: string | null;
}

export interface RecompensaPublica {
  id: number;
  nombre: string;
  descripcion: string | null;
  costoPuntos: number;
  activo: boolean;
}

export interface BarrioPublico {
  id: number;
  nombre: string;
  activo: boolean;
}

export interface MaterialPublico {
  id: number;
  nombre: string;
  puntosPorKilo: number;
  activo: boolean;
}

export interface MaterialTablero {
  materialId: number;
  material: string;
  totalKilos: number;
  totalRecolecciones: number;
}

export interface BarrioTablero {
  barrioId: number;
  barrio: string;
  totalKilos: number;
  totalRecolecciones: number;
  materiales: MaterialTablero[];
}

export interface TableroPublico {
  totalKilos: number;
  totalRecolecciones: number;
  porBarrio: BarrioTablero[];
}

export interface RespuestaLogin {
  accessToken: string;
  refreshToken: string;
  usuario: UsuarioPublico;
}

export interface RespuestaRefresco {
  accessToken: string;
  refreshToken: string;
}

export interface ListadoReportes {
  items: ReportePublico[];
  total: number;
  page: number;
  limit: number;
}

export interface ListadoReportesPendientes {
  items: ReportePendiente[];
  total: number;
  page: number;
  limit: number;
}

export interface RecoleccionRegistrada {
  id: string;
  reporteId: string;
  gestorId: string;
  pesoKg: number;
  puntosGenerados: number;
}

export interface ListadoRecompensas {
  items: RecompensaPublica[];
  total: number;
  page: number;
  limit: number;
}

export interface HistorialPuntos {
  saldoPuntos: number;
  items: MovimientoPuntosPublico[];
  total: number;
  page: number;
  limit: number;
}

export interface ResultadoCanje {
  movimientoId: string;
  recompensaId: number;
  puntosDescontados: number;
  saldoRestante: number;
}

/** Entradas (espejo de los DTOs Zod del backend). */
export interface DatosRegistro {
  nombre: string;
  correo: string;
  telefono: string;
  password: string;
  barrioId: number;
  ciudad?: string;
  direccion?: string;
  aceptaDatos: boolean;
}

export interface DatosLogin {
  correo: string;
  password: string;
}

export interface DatosActualizarPerfil {
  nombre?: string;
  telefono?: string;
  barrioId?: number;
  ciudad?: string | null;
  direccion?: string | null;
  passwordActual?: string;
  passwordNueva?: string;
}

export interface DatosCrearReporte {
  foto?: File;
  materialId: number;
  descripcion?: string;
  direccion?: string;
  latitud?: number;
  longitud?: number;
}

export interface FiltrosMisReportes {
  estado?: EstadoReporte;
  page?: number;
  limit?: number;
}

export interface FiltrosHistorialPuntos {
  tipo?: TipoMovimiento;
  page?: number;
  limit?: number;
}

export interface FiltrosRecompensas {
  page?: number;
  limit?: number;
}

export interface FiltrosPendientes {
  barrioId?: number;
  materialId?: number;
  page?: number;
  limit?: number;
}

export interface DatosRegistrarRecoleccion {
  reporteId: string;
  pesoKg: number;
}

/** Administración (RF05, RF06, RF17, RF19). */
export interface ListadoUsuarios {
  items: UsuarioPublico[];
  total: number;
  page: number;
  limit: number;
}

export interface FiltrosUsuarios {
  rol?: Rol;
  activo?: boolean;
  page?: number;
  limit?: number;
}

export interface DatosCrearUsuarioInterno {
  nombre: string;
  correo: string;
  telefono: string;
  password: string;
  rol: 'GESTOR' | 'ADMIN';
  barrioId?: number | null;
}

export interface DatosCambiarRol {
  rol: Rol;
}

export interface DatosCambiarEstado {
  activo: boolean;
}

export interface ListadoBarriosAdmin {
  items: BarrioPublico[];
  total: number;
  page: number;
  limit: number;
}

export interface ListadoMaterialesAdmin {
  items: MaterialPublico[];
  total: number;
  page: number;
  limit: number;
}

export interface ListadoRecompensasAdmin {
  items: RecompensaPublica[];
  total: number;
  page: number;
  limit: number;
}

export interface FiltrosCatalogoAdmin {
  activo?: boolean;
  page?: number;
  limit?: number;
}

export interface DatosCrearBarrio {
  nombre: string;
}

export interface DatosActualizarBarrio {
  nombre?: string;
}

export interface DatosCrearMaterial {
  nombre: string;
  puntosPorKilo: number;
}

export interface DatosActualizarMaterial {
  nombre?: string;
  puntosPorKilo?: number;
}

export interface DatosCrearRecompensa {
  nombre: string;
  descripcion?: string | null;
  costoPuntos: number;
}

export interface DatosActualizarRecompensa {
  nombre?: string;
  descripcion?: string | null;
  costoPuntos?: number;
}
