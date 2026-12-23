import type { ComponentType } from 'react'
import Barrios from './pages/Barrios'
import Materiales from './pages/Materiales'
import Pendientes from './pages/Pendientes'
import Recompensas from './pages/Recompensas'
import Usuarios from './pages/Usuarios'
import type { Rol } from './services/api'

export interface Pantalla {
  id: string
  etiqueta: string
  roles: Rol[] // roles que pueden verla y abrirla
  componente: ComponentType<{ usuarioId: string }> // id de quien inició sesión
}

// Pantallas de la app: para agregar una, se suma una línea aquí (y su import)
const PANTALLAS: Pantalla[] = [
  { id: 'pendientes', etiqueta: 'Pendientes', roles: ['GESTOR'], componente: Pendientes },
  { id: 'usuarios', etiqueta: 'Usuarios', roles: ['ADMIN'], componente: Usuarios },
  { id: 'materiales', etiqueta: 'Materiales', roles: ['ADMIN'], componente: Materiales },
  { id: 'barrios', etiqueta: 'Barrios', roles: ['ADMIN'], componente: Barrios },
  { id: 'recompensas', etiqueta: 'Recompensas', roles: ['ADMIN'], componente: Recompensas }
]

// Pantallas permitidas para un rol, en el orden del menú
export function pantallasPara(rol: Rol): Pantalla[] {
  return PANTALLAS.filter((p) => p.roles.includes(rol))
}
