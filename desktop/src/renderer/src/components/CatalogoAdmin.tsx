import { useCallback, useState, type ReactNode } from 'react'
import {
  cambiarEstadoCatalogo,
  crearEnCatalogo,
  editarCatalogo,
  listarCatalogo,
  type Barrio,
  type DatosCatalogo,
  type FiltrosCatalogo,
  type Paginacion,
  type RecursoCatalogo
} from '../services/api'
import { EtiquetaEstado, FiltroEstado } from './EstadoActivo'
import Listado from './Listado'
import ModalCatalogo, { type CampoCatalogo } from './ModalCatalogo'
import ModalConfirmar from './ModalConfirmar'
import { useListado } from './useListado'

export interface ConfigCatalogo<T> {
  recurso: RecursoCatalogo // las funciones de la API se eligen con este nombre
  titulo: string
  singular: string // en minúscula: "barrio"
  femenino?: boolean // para los avisos: "creada" en vez de "creado"
  columnas: { titulo: string; valor: (elemento: T) => ReactNode }[]
  campos: CampoCatalogo<T>[]
  avisoDesactivar: string // qué pasa al desactivar
}

type ModalAbierto<T> = { tipo: 'crear' } | { tipo: 'editar' | 'estado'; elemento: T }

const SIN_FILTROS: FiltrosCatalogo = {}

// Pantalla de administración de un catálogo: listar, crear, editar y activar o desactivar.
// T tiene al menos los datos de un barrio: id, nombre y activo
export default function CatalogoAdmin<T extends Barrio>({
  config
}: {
  config: ConfigCatalogo<T>
}): React.JSX.Element {
  const { recurso, titulo, singular, femenino, columnas, campos, avisoDesactivar } = config
  const pedir = useCallback(
    (consulta: FiltrosCatalogo & Paginacion) => listarCatalogo<T>(recurso, consulta),
    [recurso]
  )
  const listado = useListado(pedir, SIN_FILTROS)
  const [modal, setModal] = useState<ModalAbierto<T> | null>(null)
  const cerrarModal = useCallback((): void => setModal(null), [])

  // Tras una acción exitosa: cierra el modal, avisa y recarga la lista.
  // "accion" llega sin la última letra ("cread"), que depende del género
  function alTerminar(accion: string, { nombre }: T): void {
    cerrarModal()
    const inicio = singular[0].toUpperCase() + singular.slice(1)
    listado.avisarYRecargar(`${inicio} ${accion}${femenino ? 'a' : 'o'}: ${nombre}`)
  }

  // Si la API falla, el error sube al modal, que lo muestra sin cerrarse
  async function crear(datos: DatosCatalogo): Promise<void> {
    alTerminar('cread', await crearEnCatalogo<T>(recurso, datos))
  }

  async function editar(id: number, datos: DatosCatalogo): Promise<void> {
    alTerminar('actualizad', await editarCatalogo<T>(recurso, id, datos))
  }

  async function cambiarEstado({ id, activo }: T): Promise<void> {
    const actualizado = await cambiarEstadoCatalogo<T>(recurso, id, !activo)
    alTerminar(activo ? 'desactivad' : 'activad', actualizado)
  }

  return (
    <>
      <Listado
        titulo={titulo}
        textoCrear={`Crear ${singular}`}
        textoVacio="No hay registros con este filtro."
        listado={listado}
        filtros={
          <FiltroEstado
            activo={listado.filtros.activo}
            onCambio={(activo) => listado.filtrar({ activo })}
          />
        }
        onCrear={() => setModal({ tipo: 'crear' })}
      >
        <table className="tabla tabla-catalogo">
          <thead>
            <tr>
              {columnas.map((c) => (
                <th key={c.titulo}>{c.titulo}</th>
              ))}
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {listado.items.map((elemento) => (
              <tr key={elemento.id}>
                {columnas.map((c) => (
                  <td key={c.titulo}>{c.valor(elemento)}</td>
                ))}
                <td>
                  <EtiquetaEstado activo={elemento.activo} />
                </td>
                <td>
                  <div className="tabla-acciones">
                    <button
                      className="tabla-boton secundario"
                      onClick={() => setModal({ tipo: 'editar', elemento })}
                    >
                      Editar
                    </button>
                    <button
                      className={`tabla-boton secundario${elemento.activo ? ' peligro' : ''}`}
                      onClick={() => setModal({ tipo: 'estado', elemento })}
                    >
                      {elemento.activo ? 'Desactivar' : 'Activar'}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Listado>

      {/* Modales: crear, editar y activar o desactivar */}
      {modal?.tipo === 'crear' && (
        <ModalCatalogo
          titulo={`Crear ${singular}`}
          campos={campos}
          onGuardar={crear}
          onCerrar={cerrarModal}
        />
      )}
      {modal?.tipo === 'editar' && (
        <ModalCatalogo
          titulo={`Editar ${singular}`}
          campos={campos}
          elemento={modal.elemento}
          onGuardar={(datos) => editar(modal.elemento.id, datos)}
          onCerrar={cerrarModal}
        />
      )}
      {modal?.tipo === 'estado' && (
        <ModalConfirmar
          titulo={`${modal.elemento.activo ? 'Desactivar' : 'Activar'} ${singular}`}
          mensaje={`${modal.elemento.nombre}: ${modal.elemento.activo ? avisoDesactivar : 'Volverá a estar disponible para elegir.'}`}
          textoBoton={modal.elemento.activo ? 'Desactivar' : 'Activar'}
          textoEnviando={modal.elemento.activo ? 'Desactivando...' : 'Activando...'}
          onConfirmar={() => cambiarEstado(modal.elemento)}
          onCancelar={cerrarModal}
        />
      )}
    </>
  )
}
