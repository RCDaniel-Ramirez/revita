import type { ReactNode } from 'react'
import type { EstadoListado } from './useListado'
import '../assets/tabla.css'

interface Props {
  titulo: string
  textoTotal?: string // va después del número: "25 por recoger"
  textoCrear?: string // sin esto no hay botón de crear
  textoVacio: string
  listado: EstadoListado
  filtros: ReactNode
  onCrear?: () => void
  className?: string
  children: ReactNode // la tabla
}

// Vista común de las pantallas con lista: encabezado, filtros, mensajes y paginación
export default function Listado({
  titulo,
  textoTotal = 'en total',
  textoCrear,
  textoVacio,
  listado,
  filtros,
  onCrear,
  className,
  children
}: Props): React.JSX.Element {
  const { total, vacio, cargando, error, aviso, page, totalPaginas, irA, recargar } = listado

  return (
    <section className={className}>
      {/* Encabezado: título y total a la izquierda, botones a la derecha */}
      <header className="lista-encabezado">
        <div>
          <h1>{titulo}</h1>
          <p>
            {total} {textoTotal}
          </p>
        </div>
        <div className="lista-acciones">
          {onCrear && <button onClick={onCrear}>{textoCrear}</button>}
          <button onClick={recargar} disabled={cargando}>
            {cargando ? 'Cargando...' : 'Actualizar'}
          </button>
        </div>
      </header>

      <div className="lista-filtros">{filtros}</div>

      {/* Aviso de acción exitosa */}
      {aviso && (
        <p className="lista-aviso" role="status">
          {aviso}
        </p>
      )}

      {/* Mensajes: error o lista vacía */}
      {error && <div className="lista-error">{error}</div>}

      {!error && !cargando && vacio && <p className="lista-vacio">{textoVacio}</p>}

      {/* Tabla y paginación. Con error se ocultan: los datos viejos no serían los del filtro */}
      {!error && !vacio && (
        <>
          {children}

          <nav className="lista-paginacion" aria-label="Paginación">
            <button onClick={() => irA(page - 1)} disabled={cargando || page <= 1}>
              Anterior
            </button>
            <span>
              Página {page} de {totalPaginas}
            </span>
            <button onClick={() => irA(page + 1)} disabled={cargando || page >= totalPaginas}>
              Siguiente
            </button>
          </nav>
        </>
      )}
    </section>
  )
}
