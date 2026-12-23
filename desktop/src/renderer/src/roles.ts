import type { Rol } from './services/api'

// Nombre de cada rol tal como se muestra en pantalla
export const ETIQUETAS_ROL: Record<Rol, string> = {
  CIUDADANO: 'Ciudadano',
  GESTOR: 'Gestor',
  ADMIN: 'Admin'
}
