import type { ReactNode } from 'react'
import type { Rol } from '../services/api'
import LogoRevita from './LogoRevita'
import './layout.css'

interface Props {
  nombreUsuario: string
  rol: Rol
  onCerrarSesion: () => void
  children: ReactNode
}

// Opciones del menú: para agregar una pantalla se suma una línea aquí
const MENU = [{ etiqueta: 'Pendientes', ruta: '/pendientes' }]

// Pantalla activa. Es fija mientras solo exista una; con más pantallas vendrá de la navegación.
const RUTA_ACTIVA = '/pendientes'

export default function Layout({
  nombreUsuario,
  rol,
  onCerrarSesion,
  children
}: Props): React.JSX.Element {
  return (
    <div className="layout">
      {/* Barra lateral */}
      <aside className="layout-lateral">
        {/* Marca: logo, nombre y tipo de panel */}
        <div className="layout-marca">
          <LogoRevita className="layout-logo" />
          <div>
            <p className="layout-nombre">
              Re<span>Vita</span>
            </p>
            <p className="layout-panel">Gestor</p>
          </div>
        </div>

        {/* Menú: se arma recorriendo el arreglo MENU */}
        <nav className="layout-menu">
          {MENU.map((item) => (
            <button
              key={item.ruta}
              type="button"
              aria-current={item.ruta === RUTA_ACTIVA ? 'page' : undefined}
            >
              {item.etiqueta}
            </button>
          ))}
        </nav>

        {/* Usuario y cierre de sesión */}
        <div className="layout-usuario">
          <p className="layout-usuario-nombre">{nombreUsuario}</p>
          <p className="layout-usuario-rol">{rol}</p>
          <button type="button" onClick={onCerrarSesion}>
            Cerrar sesión
          </button>
        </div>
      </aside>

      {/* Contenido de la pantalla actual */}
      <main className="layout-contenido">{children}</main>
    </div>
  )
}
