import { useCallback, useState } from 'react'
import { EtiquetaEstado, FiltroEstado } from '../components/EstadoActivo'
import Listado from '../components/Listado'
import ModalCambiarRol from '../components/ModalCambiarRol'
import ModalConfirmar from '../components/ModalConfirmar'
import ModalUsuario from '../components/ModalUsuario'
import { useListado } from '../components/useListado'
import { ETIQUETAS_ROL } from '../roles'
import {
  cambiarEstadoUsuario,
  cambiarRolUsuario,
  listarUsuarios,
  type FiltrosUsuarios,
  type Rol,
  type UsuarioPublico
} from '../services/api'
import './usuarios.css'

const SIN_FILTROS: FiltrosUsuarios = {}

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
  const listado = useListado(listarUsuarios, SIN_FILTROS)
  const [modal, setModal] = useState<ModalAbierto | null>(null)

  const cerrarModal = useCallback((): void => setModal(null), [])

  // Tras una acción exitosa: cierra el modal, avisa y recarga la lista
  function alTerminar(texto: string): void {
    cerrarModal()
    listado.avisarYRecargar(texto)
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

  return (
    <>
      <Listado
        className="usuarios"
        titulo="Usuarios"
        textoCrear="Crear usuario"
        textoVacio="No hay usuarios con estos filtros."
        listado={listado}
        filtros={
          <>
            <label>
              Rol
              <select
                value={listado.filtros.rol ?? ''}
                onChange={(e) => listado.filtrar({ rol: (e.target.value as Rol) || undefined })}
              >
                <option value="">Todos</option>
                {Object.entries(ETIQUETAS_ROL).map(([rol, etiqueta]) => (
                  <option key={rol} value={rol}>
                    {etiqueta}
                  </option>
                ))}
              </select>
            </label>
            <FiltroEstado
              activo={listado.filtros.activo}
              onCambio={(activo) => listado.filtrar({ activo })}
            />
          </>
        }
        onCrear={() => setModal({ tipo: 'crear' })}
      >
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
            {listado.items.map((u) => (
              <tr key={u.id}>
                <td>{u.nombre}</td>
                <td className="usuarios-correo">
                  <Correo correo={u.correo} />
                </td>
                <td>{u.telefono}</td>
                <td>{ETIQUETAS_ROL[u.rol]}</td>
                <td>
                  <EtiquetaEstado activo={u.activo} />
                </td>
                <td>{u.saldoPuntos.toLocaleString('es-CO')}</td>
                <td>{new Date(u.fechaRegistro).toLocaleDateString('es-CO')}</td>
                <td>
                  {/* En la fila propia se deshabilitan; el servidor tampoco lo permite */}
                  <div className="tabla-acciones">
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
      </Listado>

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
    </>
  )
}
