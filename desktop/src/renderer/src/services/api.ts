const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api/v1'

export type Rol = 'CIUDADANO' | 'GESTOR' | 'ADMIN'
export type RolInterno = Exclude<Rol, 'CIUDADANO'>

export interface UsuarioPublico {
  id: string
  nombre: string
  correo: string
  telefono: string
  rol: Rol
  barrioId: number | null
  saldoPuntos: number
  activo: boolean
  fechaRegistro: string
}

// El usuario de la sesión tiene los mismos datos
export type Usuario = UsuarioPublico

export interface LoginResponse {
  accessToken: string
  refreshToken: string
  usuario: Usuario
}

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

let accessToken: string | null = null

export function setAccessToken(token: string | null): void {
  accessToken = token
}

async function request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`

  let res: Response
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined
    })
  } catch {
    throw new ApiError('No se pudo conectar con el servidor. ¿Está encendida la API?', 0)
  }

  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new ApiError((data as { error?: string }).error ?? 'Error inesperado', res.status)
  }
  return data as T
}

export function login(correo: string, password: string): Promise<LoginResponse> {
  return request<LoginResponse>('/auth/login', 'POST', { correo, password })
}

export interface ReportePendiente {
  id: string
  ciudadanoId: string
  materialId: number
  materialNombre: string
  barrioId: number
  barrioNombre: string
  descripcion: string | null
  fotoUrl: string
  latitud: number | null
  longitud: number | null
  fechaCreacion: string
}

// Respuesta de los listados paginados
export interface Listado<T> {
  items: T[]
  total: number
  page: number
  limit: number
}

export interface Paginacion {
  page: number
  limit: number
}

export function listarPendientes(page = 1, limit = 20): Promise<Listado<ReportePendiente>> {
  return request<Listado<ReportePendiente>>(`/recolecciones/pendientes?page=${page}&limit=${limit}`)
}

// La API entrega la foto como "/uploads/xxx.jpg"; aquí se arma la dirección completa.
export function urlFoto(fotoUrl: string): string {
  return new URL(API_URL).origin + fotoUrl
}

export interface Recoleccion {
  id: string
  reporteId: string
  gestorId: string
  pesoKg: number
  puntosGenerados: number
}

// Registra la recolección de un reporte; la API responde { recoleccion: {...} }.
export async function registrarRecoleccion(
  reporteId: string,
  pesoKg: number
): Promise<Recoleccion> {
  const data = await request<{ recoleccion: Recoleccion }>('/recolecciones', 'POST', {
    reporteId,
    pesoKg
  })
  return data.recoleccion
}

export interface FiltrosUsuarios {
  rol?: Rol
  activo?: boolean
}

// Arma "?a=1&b=2"; los filtros sin valor no se envían
function aParametros(filtros: object): string {
  const params = new URLSearchParams()
  for (const [clave, valor] of Object.entries(filtros)) {
    if (valor !== undefined) params.set(clave, String(valor))
  }
  return `?${params}`
}

// Lista de usuarios (solo ADMIN)
export function listarUsuarios(
  consulta: FiltrosUsuarios & Paginacion
): Promise<Listado<UsuarioPublico>> {
  return request<Listado<UsuarioPublico>>(`/admin/usuarios${aParametros(consulta)}`)
}

export interface NuevoUsuario {
  nombre: string
  correo: string
  telefono: string
  password: string
  rol: RolInterno
  barrioId?: number
}

// Crea un gestor o administrador (solo ADMIN); la API responde { usuario: {...} }.
export async function crearUsuario(datos: NuevoUsuario): Promise<UsuarioPublico> {
  const data = await request<{ usuario: UsuarioPublico }>('/admin/usuarios', 'POST', datos)
  return data.usuario
}

// Cambia el rol de un usuario (solo ADMIN); la API responde { usuario: {...} }.
export async function cambiarRolUsuario(id: string, rol: Rol): Promise<UsuarioPublico> {
  const data = await request<{ usuario: UsuarioPublico }>(`/admin/usuarios/${id}/rol`, 'PATCH', {
    rol
  })
  return data.usuario
}

// Activa o desactiva una cuenta (solo ADMIN); la API responde { usuario: {...} }.
export async function cambiarEstadoUsuario(id: string, activo: boolean): Promise<UsuarioPublico> {
  const data = await request<{ usuario: UsuarioPublico }>(`/admin/usuarios/${id}/estado`, 'PATCH', {
    activo
  })
  return data.usuario
}

export interface Barrio {
  id: number
  nombre: string
  activo: boolean
}

export interface Material extends Barrio {
  puntosPorKilo: number
}

export interface Recompensa extends Barrio {
  descripcion: string | null
  costoPuntos: number
}

// Barrios activos para los selectores (catálogo público); la API responde { items: [...] }.
export async function listarBarriosActivos(): Promise<Barrio[]> {
  const data = await request<{ items: Barrio[] }>('/catalogo/barrios')
  return data.items
}

// --- Administración de catálogos (solo ADMIN): una función por operación ---

export type RecursoCatalogo = 'barrios' | 'materiales' | 'recompensas'
export type DatosCatalogo = Record<string, string | number>

export interface FiltrosCatalogo {
  activo?: boolean
}

// Nombre con el que la API envuelve cada registro: { barrio: {...} }, { material: {...} }...
const ENVOLTURA: Record<RecursoCatalogo, string> = {
  barrios: 'barrio',
  materiales: 'material',
  recompensas: 'recompensa'
}

async function guardarCatalogo<T>(
  recurso: RecursoCatalogo,
  ruta: string,
  method: 'POST' | 'PATCH',
  datos: object
): Promise<T> {
  const data = await request<Record<string, T>>(`/admin/${recurso}${ruta}`, method, datos)
  return data[ENVOLTURA[recurso]]
}

export function listarCatalogo<T>(
  recurso: RecursoCatalogo,
  consulta: FiltrosCatalogo & Paginacion
): Promise<Listado<T>> {
  return request<Listado<T>>(`/admin/${recurso}${aParametros(consulta)}`)
}

export function crearEnCatalogo<T>(recurso: RecursoCatalogo, datos: DatosCatalogo): Promise<T> {
  return guardarCatalogo<T>(recurso, '', 'POST', datos)
}

// "datos" lleva solo los campos que cambiaron
export function editarCatalogo<T>(
  recurso: RecursoCatalogo,
  id: number,
  datos: DatosCatalogo
): Promise<T> {
  return guardarCatalogo<T>(recurso, `/${id}`, 'PATCH', datos)
}

export function cambiarEstadoCatalogo<T>(
  recurso: RecursoCatalogo,
  id: number,
  activo: boolean
): Promise<T> {
  return guardarCatalogo<T>(recurso, `/${id}/estado`, 'PATCH', { activo })
}
