import { useCallback, useEffect, useState } from 'react'
import ModalUsuario from '../components/ModalUsuario'
import { ETIQUETAS_ROL } from '../roles'
import { listarUsuarios, ApiError, type Rol, type UsuarioPublico } from '../services/api'
import '../assets/tabla.css'
import './usuarios.css'

const POR_PAGINA = 20
const DURACION_AVISO_MS = 5000 // tiempo que se ve el aviso verde

// Lo que se le pide a la API; '' significa "Todos"
interface Consulta {
  rol: Rol | ''
  estado: 'activo' | 'inactivo' | ''
  page: number
}

// Correo que, si no cabe, se parte después de la @
function Correo({ correo }: { correo: string }): React.JSX.Element {
  const [nombre, dominio] = correo.split('@')
  return (
    <>
      {nombre}@<wbr />
      {dominio}
    </>
  )
}

export default function Usuarios(): React.JSX.Element {
  const [usuarios, setUsuarios] = useState<UsuarioPublico[]>([])
  const [total, setTotal] = useState(0)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [consulta, setConsulta] = useState<Consulta>({ rol: '', estado: '', page: 1 })
  const [creando, setCreando] = useState(false) // modal abierto
  // Aviso verde con el nombre del último usuario creado
  const [aviso, setAviso] = useState<{ nombre: string } | null>(null)

  // Pide la lista al abrir la pantalla y cada vez que cambia la consulta.
  // El estado solo cambia después del await ("cargando" ya empieza en true).
  useEffect(() => {
    let vigente = true // pasa a false si se sale de la pantalla o empieza otra carga

    async function traerLista(): Promise<void> {
      try {
        const data = await listarUsuarios({
          rol: consulta.rol || undefined,
          activo: consulta.estado ? consulta.estado === 'activo' : undefined,
          page: consulta.page,
          limit: POR_PAGINA
        })
        if (!vigente) return
        setUsuarios(data.items)
        setTotal(data.total)
      } catch (err) {
        if (!vigente) return
        setError(err instanceof ApiError ? err.message : 'Error inesperado')
      }
      setCargando(false)
    }

    void traerLista()
    return () => {
      vigente = false
    }
  }, [consulta])

  // El aviso verde se quita solo
  useEffect(() => {
    if (!aviso) return
    const espera = window.setTimeout(() => setAviso(null), DURACION_AVISO_MS)
    return () => window.clearTimeout(espera)
  }, [aviso])

  const cerrarModal = useCallback((): void => setCreando(false), [])

  // Tras crear: cierra el modal, avisa y recarga la lista
  function alCrear(usuario: UsuarioPublico): void {
    cerrarModal()
    setAviso({ nombre: usuario.nombre })
    consultar()
  }

  // Cambia filtros o página y vuelve a pedir la lista; sin cambios, solo recarga
  function consultar(cambios: Partial<Consulta> = {}): void {
    setCargando(true)
    setError('')
    setConsulta((actual) => ({ ...actual, ...cambios }))
  }

  const totalPaginas = Math.max(1, Math.ceil(total / POR_PAGINA))

  return (
    <section>
      {/* Encabezado: título y total a la izquierda, botones a la derecha */}
      <header className="lista-encabezado">
        <div>
          <h1>Usuarios</h1>
          <p>{total} en total</p>
        </div>
        <div className="lista-acciones">
          <button onClick={() => setCreando(true)}>Crear usuario</button>
          <button onClick={() => consultar()} disabled={cargando}>
            {cargando ? 'Cargando...' : 'Actualizar'}
          </button>
        </div>
      </header>

      {/* Filtros: al cambiar uno se vuelve a la página 1 */}
      <div className="usuarios-filtros">
        <label>
          Rol
          <select
            value={consulta.rol}
            onChange={(e) => consultar({ rol: e.target.value as Consulta['rol'], page: 1 })}
          >
            <option value="">Todos</option>
            {Object.entries(ETIQUETAS_ROL).map(([rol, etiqueta]) => (
              <option key={rol} value={rol}>
                {etiqueta}
              </option>
            ))}
          </select>
        </label>
        <label>
          Estado
          <select
            value={consulta.estado}
            onChange={(e) => consultar({ estado: e.target.value as Consulta['estado'], page: 1 })}
          >
            <option value="">Todos</option>
            <option value="activo">Activo</option>
            <option value="inactivo">Inactivo</option>
          </select>
        </label>
      </div>

      {/* Aviso de usuario creado */}
      {aviso && (
        <p className="lista-aviso" role="status">
          Usuario creado: {aviso.nombre}.
        </p>
      )}

      {/* Mensajes: error o lista vacía */}
      {error && <div className="lista-error">{error}</div>}

      {!error && !cargando && usuarios.length === 0 && (
        <p className="lista-vacio">No hay usuarios con estos filtros.</p>
      )}

      {/* Tabla y paginación. Con error se ocultan: los datos viejos no serían los del filtro */}
      {!error && usuarios.length > 0 && (
        <>
          <table className="tabla">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Correo</th>
                <th>Teléfono</th>
                <th>Rol</th>
                <th>Estado</th>
                <th>Puntos</th>
                <th>Fecha de registro</th>
              </tr>
            </thead>
            <tbody>
              {usuarios.map((u) => (
                <tr key={u.id}>
                  <td>{u.nombre}</td>
                  <td className="usuarios-correo">
                    <Correo correo={u.correo} />
                  </td>
                  <td>{u.telefono}</td>
                  <td>{ETIQUETAS_ROL[u.rol]}</td>
                  <td>
                    <span className={u.activo ? 'usuarios-estado activo' : 'usuarios-estado'}>
                      {u.activo ? 'Activo' : 'Inactivo'}
                    </span>
                  </td>
                  <td>{u.saldoPuntos.toLocaleString('es-CO')}</td>
                  <td>{new Date(u.fechaRegistro).toLocaleDateString('es-CO')}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <nav className="usuarios-paginacion" aria-label="Paginación">
            <button
              onClick={() => consultar({ page: consulta.page - 1 })}
              disabled={cargando || consulta.page <= 1}
            >
              Anterior
            </button>
            <span>
              Página {consulta.page} de {totalPaginas}
            </span>
            <button
              onClick={() => consultar({ page: consulta.page + 1 })}
              disabled={cargando || consulta.page >= totalPaginas}
            >
              Siguiente
            </button>
          </nav>
        </>
      )}

      {/* Modal para crear un gestor o administrador */}
      {creando && <ModalUsuario onCerrar={cerrarModal} onCreado={alCrear} />}
    </section>
  )
}
