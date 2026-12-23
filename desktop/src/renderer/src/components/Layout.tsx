import type { ReactNode } from 'react'
import type { Pantalla } from '../pantallas'
import { ETIQUETAS_ROL } from '../roles'
import type { Rol } from '../services/api'
import LogoRevita from './LogoRevita'
import './layout.css'

interface Props {
  nombreUsuario: string
  rol: Rol
  menu: Pantalla[] // ya filtrado según el rol
  pantallaActiva?: string
  onNavegar: (id: string) => void
  onCerrarSesion: () => void
  children: ReactNode
}

export default function Layout({
  nombreUsuario,
  rol,
  menu,
  pantallaActiva,
  onNavegar,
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
            <p className="layout-panel">{ETIQUETAS_ROL[rol]}</p>
          </div>
        </div>

        {/* Menú: solo las pantallas permitidas para el rol */}
        <nav className="layout-menu">
          {menu.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-current={item.id === pantallaActiva ? 'page' : undefined}
              onClick={() => onNavegar(item.id)}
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
