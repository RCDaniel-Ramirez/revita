import { useCallback, useEffect, useRef, useState } from 'react'
import FotoReporte from '../components/FotoReporte'
import Listado from '../components/Listado'
import ModalRecoleccion from '../components/ModalRecoleccion'
import { useListado } from '../components/useListado'
import {
  listarBarriosActivos,
  listarMaterialesActivos,
  listarPendientes,
  type Barrio,
  type FiltrosPendientes,
  type ReportePendiente
} from '../services/api'
import './pendientes.css'

const ESPERA_CIERRE_MS = 1500 // tiempo para leer el "Listo" del modal
const SIN_FILTROS: FiltrosPendientes = {}

// Dirección escrita por el ciudadano; si no hay, las coordenadas del GPS
function ubicacion({ direccion, latitud, longitud }: ReportePendiente): string {
  if (direccion) return direccion
  if (latitud === null || longitud === null) return '—'
  return `${latitud.toFixed(4)}, ${longitud.toFixed(4)}`
}

interface PropsFiltro {
  etiqueta: string
  pedir: () => Promise<Barrio[]> // un material también tiene id y nombre
  valor?: number // sin valor = Todos
  onCambio: (id?: number) => void
}

// Selector que carga sus opciones de un catálogo. "pedir" debe ser estable entre renders
function FiltroCatalogo({ etiqueta, pedir, valor, onCambio }: PropsFiltro): React.JSX.Element {
  const [opciones, setOpciones] = useState<Barrio[]>([])
  const [fallo, setFallo] = useState(false)

  useEffect(() => {
    let vigente = true // pasa a false si se sale de la pantalla
    pedir()
      .then((items) => vigente && setOpciones(items))
      .catch(() => vigente && setFallo(true))
    return () => {
      vigente = false
    }
  }, [pedir])

  return (
    <label>
      {etiqueta}
      <select
        value={valor ?? ''}
        onChange={(e) => onCambio(Number(e.target.value) || undefined)}
        disabled={fallo}
      >
        <option value="">{fallo ? 'No disponible' : 'Todos'}</option>
        {opciones.map((o) => (
          <option key={o.id} value={o.id}>
            {o.nombre}
          </option>
        ))}
      </select>
    </label>
  )
}

export default function Pendientes(): React.JSX.Element {
  const listado = useListado(listarPendientes, SIN_FILTROS)
  // Reporte abierto en el modal (null = modal cerrado)
  const [seleccionado, setSeleccionado] = useState<ReportePendiente | null>(null)
  const esperaCierre = useRef<number | undefined>(undefined)

  // Si se sale de la pantalla, cancela el cierre pendiente
  useEffect(() => () => window.clearTimeout(esperaCierre.current), [])

  const cerrarModal = useCallback((): void => setSeleccionado(null), [])

  // Tras registrar: espera un momento, cierra el modal, avisa y recarga la lista
  function alRegistrar(reporteId: string, puntos: number): void {
    window.clearTimeout(esperaCierre.current)
    esperaCierre.current = window.setTimeout(() => {
      // Solo cierra este modal, por si ya se abrió el de otro reporte
      setSeleccionado((actual) => (actual?.id === reporteId ? null : actual))
      listado.avisarYRecargar(`Recolección registrada: se generaron ${puntos} puntos.`)
    }, ESPERA_CIERRE_MS)
  }

  return (
    <>
      <Listado
        titulo="Reportes pendientes"
        textoTotal="por recoger"
        textoVacio="No hay reportes pendientes con estos filtros."
        listado={listado}
        filtros={
          <>
            <FiltroCatalogo
              etiqueta="Barrio"
              pedir={listarBarriosActivos}
              valor={listado.filtros.barrioId}
              onCambio={(barrioId) => listado.filtrar({ barrioId })}
            />
            <FiltroCatalogo
              etiqueta="Material"
              pedir={listarMaterialesActivos}
              valor={listado.filtros.materialId}
              onCambio={(materialId) => listado.filtrar({ materialId })}
            />
          </>
        }
      >
        <table className="tabla">
          <thead>
            <tr>
              <th>Foto</th>
              <th>Material</th>
              <th>Barrio</th>
              <th>Descripción</th>
              <th>Ubicación</th>
              <th>Fecha</th>
              <th>Acción</th>
            </tr>
          </thead>
          <tbody>
            {listado.items.map((r) => (
              <tr key={r.id}>
                <td>
                  <FotoReporte
                    className="pendientes-foto"
                    fotoUrl={r.fotoUrl}
                    alt={`Reporte de ${r.materialNombre}`}
                  />
                </td>
                <td>{r.materialNombre}</td>
                <td>{r.barrioNombre}</td>
                <td>{r.descripcion ?? '—'}</td>
                <td>{ubicacion(r)}</td>
                <td>{new Date(r.fechaCreacion).toLocaleString('es-CO')}</td>
                <td>
                  <button className="tabla-boton" onClick={() => setSeleccionado(r)}>
                    Registrar recolección
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Listado>

      {/* Modal para registrar la recolección del reporte elegido */}
      {seleccionado && (
        <ModalRecoleccion
          key={seleccionado.id}
          reporte={seleccionado}
          onCerrar={cerrarModal}
          onRegistrado={(puntos) => alRegistrar(seleccionado.id, puntos)}
        />
      )}
    </>
  )
}
