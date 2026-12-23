const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api/v1'

export type Rol = 'CIUDADANO' | 'GESTOR' | 'ADMIN'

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

export interface ListadoPendientes {
  items: ReportePendiente[]
  total: number
  page: number
  limit: number
}

export function listarPendientes(page = 1, limit = 20): Promise<ListadoPendientes> {
  return request<ListadoPendientes>(`/recolecciones/pendientes?page=${page}&limit=${limit}`)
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

export interface ListadoUsuarios {
  items: UsuarioPublico[]
  total: number
  page: number
  limit: number
}

export interface FiltrosUsuarios {
  rol?: Rol
  activo?: boolean
  page: number
  limit: number
}

// Lista de usuarios (solo ADMIN). Los filtros sin valor no se envían.
export function listarUsuarios(filtros: FiltrosUsuarios): Promise<ListadoUsuarios> {
  const params = new URLSearchParams()
  for (const [clave, valor] of Object.entries(filtros)) {
    if (valor !== undefined) params.set(clave, String(valor))
  }
  return request<ListadoUsuarios>(`/admin/usuarios?${params}`)
}
