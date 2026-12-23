import type { Rol } from './services/api'

// Nombre de cada rol tal como se muestra en pantalla
export const ETIQUETAS_ROL: Record<Rol, string> = {
  CIUDADANO: 'Ciudadano',
  GESTOR: 'Gestor',
  ADMIN: 'Admin'
}

// Nombre completo, para los selectores de los formularios
export const NOMBRES_ROL: Record<Rol, string> = { ...ETIQUETAS_ROL, ADMIN: 'Administrador' }
