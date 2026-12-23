import { useCallback, useEffect, useState } from 'react'
import ModalCambiarRol from '../components/ModalCambiarRol'
import ModalConfirmar from '../components/ModalConfirmar'
import ModalUsuario from '../components/ModalUsuario'
import { ETIQUETAS_ROL } from '../roles'
import {
  ApiError,
  cambiarEstadoUsuario,
  cambiarRolUsuario,
  listarUsuarios,
  type Rol,
  type UsuarioPublico
} from '../services/api'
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

// Modal abierto; los de rol y estado necesitan saber sobre quién actúan
type ModalAbierto = { tipo: 'crear' } | { tipo: 'rol' | 'estado'; usuario: UsuarioPublico }

interface Props {
  usuarioId: string // quien inició sesión: no puede cambiarse a sí mismo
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

export default function Usuarios({ usuarioId }: Props): React.JSX.Element {
  const [usuarios, setUsuarios] = useState<UsuarioPublico[]>([])
  const [total, setTotal] = useState(0)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [consulta, setConsulta] = useState<Consulta>({ rol: '', estado: '', page: 1 })
  const [modal, setModal] = useState<ModalAbierto | null>(null)
  // Aviso verde de la última acción exitosa
  const [aviso, setAviso] = useState<{ texto: string } | null>(null)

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
        // Si la página quedó vacía tras un cambio, va a la última que exista
        if (data.items.length === 0 && consulta.page > 1) {
          const ultima = Math.max(1, Math.ceil(data.total / POR_PAGINA))
          setConsulta((actual) => ({ ...actual, page: Math.min(ultima, actual.page - 1) }))
          return
        }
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

  const cerrarModal = useCallback((): void => setModal(null), [])

  // Tras una acción exitosa: cierra el modal, avisa y recarga la lista
  function alTerminar(texto: string): void {
    cerrarModal()
    setAviso({ texto })
    consultar()
  }

  // Si la API falla, el error sube al modal, que lo muestra sin cerrarse
  async function guardarRol(usuario: UsuarioPublico, rol: Rol): Promise<void> {
    const { nombre } = await cambiarRolUsuario(usuario.id, rol)
    alTerminar(`Rol actualizado: ${nombre}`)
  }

  async function guardarEstado(usuario: UsuarioPublico, activo: boolean): Promise<void> {
    const { nombre } = await cambiarEstadoUsuario(usuario.id, activo)
    alTerminar(`Cuenta ${activo ? 'activada' : 'desactivada'}: ${nombre}`)
  }

  // Cambia filtros o página y vuelve a pedir la lista; sin cambios, solo recarga
  function consultar(cambios: Partial<Consulta> = {}): void {
    setCargando(true)
    setError('')
    setConsulta((actual) => ({ ...actual, ...cambios }))
  }

  const totalPaginas = Math.max(1, Math.ceil(total / POR_PAGINA))

  return (
    <section className="usuarios">
      {/* Encabezado: título y total a la izquierda, botones a la derecha */}
      <header className="lista-encabezado">
        <div>
          <h1>Usuarios</h1>
          <p>{total} en total</p>
        </div>
        <div className="lista-acciones">
          <button onClick={() => setModal({ tipo: 'crear' })}>Crear usuario</button>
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

      {/* Aviso de acción exitosa */}
      {aviso && (
        <p className="lista-aviso" role="status">
          {aviso.texto}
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
          <table className="tabla usuarios-tabla">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Correo</th>
                <th>Teléfono</th>
                <th>Rol</th>
                <th>Estado</th>
                <th>Puntos</th>
                <th>Fecha de registro</th>
                <th>Acciones</th>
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
                  <td>
                    {/* En la fila propia se deshabilitan; el servidor tampoco lo permite */}
                    <div className="usuarios-acciones">
                      <button
                        className="tabla-boton secundario"
                        onClick={() => setModal({ tipo: 'rol', usuario: u })}
                        disabled={u.id === usuarioId}
                        title={u.id === usuarioId ? 'No puedes cambiar tu propio rol' : undefined}
                      >
                        Cambiar rol
                      </button>
                      <button
                        className={`tabla-boton secundario${u.activo ? ' peligro' : ''}`}
                        onClick={() => setModal({ tipo: 'estado', usuario: u })}
                        disabled={u.id === usuarioId}
                        title={
                          u.id === usuarioId ? 'No puedes desactivar tu propia cuenta' : undefined
                        }
                      >
                        {u.activo ? 'Desactivar' : 'Activar'}
                      </button>
                    </div>
                  </td>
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

      {/* Modales: crear, cambiar rol y activar o desactivar */}
      {modal?.tipo === 'crear' && (
        <ModalUsuario
          onCerrar={cerrarModal}
          onCreado={(u) => alTerminar(`Usuario creado: ${u.nombre}`)}
        />
      )}
      {modal?.tipo === 'rol' && (
        <ModalCambiarRol
          usuario={modal.usuario}
          onGuardar={(rol) => guardarRol(modal.usuario, rol)}
          onCerrar={cerrarModal}
        />
      )}
      {modal?.tipo === 'estado' && (
        <ModalConfirmar
          titulo={modal.usuario.activo ? 'Desactivar cuenta' : 'Activar cuenta'}
          mensaje={
            modal.usuario.activo
              ? `Se cerrarán las sesiones de ${modal.usuario.nombre} y no podrá ingresar hasta que se active de nuevo.`
              : `${modal.usuario.nombre} podrá volver a ingresar con su correo y contraseña.`
          }
          textoBoton={modal.usuario.activo ? 'Desactivar' : 'Activar'}
          textoEnviando={modal.usuario.activo ? 'Desactivando...' : 'Activando...'}
          onConfirmar={() => guardarEstado(modal.usuario, !modal.usuario.activo)}
          onCancelar={cerrarModal}
        />
      )}
    </section>
  )
}
