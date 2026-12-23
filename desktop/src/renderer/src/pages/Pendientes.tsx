import { useCallback, useEffect, useRef, useState } from 'react'
import ModalRecoleccion from '../components/ModalRecoleccion'
import { listarPendientes, urlFoto, ApiError, type ReportePendiente } from '../services/api'
import '../assets/tabla.css'
import './pendientes.css'

const ESPERA_CIERRE_MS = 1500 // tiempo para leer el "Listo" del modal
const DURACION_AVISO_MS = 5000 // tiempo que se ve el aviso verde

export default function Pendientes(): React.JSX.Element {
  const [reportes, setReportes] = useState<ReportePendiente[]>([])
  const [total, setTotal] = useState(0)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  // Reporte abierto en el modal (null = modal cerrado)
  const [seleccionado, setSeleccionado] = useState<ReportePendiente | null>(null)
  // Aviso verde con los puntos de la última recolección
  const [aviso, setAviso] = useState<{ puntos: number } | null>(null)
  const esperaCierre = useRef<number | undefined>(undefined)

  // Cada vez que este número cambia, el efecto de abajo vuelve a pedir la lista
  const [recarga, setRecarga] = useState(0)

  // Pide la lista al abrir la pantalla y en cada recarga.
  // El estado solo cambia después del await ("cargando" ya empieza en true).
  useEffect(() => {
    let vigente = true // pasa a false si se sale de la pantalla o empieza otra carga

    async function traerLista(): Promise<void> {
      try {
        const data = await listarPendientes()
        if (!vigente) return
        setReportes(data.items)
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
  }, [recarga])

  // Recarga (botón Actualizar y después de registrar): muestra "Cargando..." y limpia el error
  function cargar(): void {
    setCargando(true)
    setError('')
    setRecarga((n) => n + 1)
  }

  // Si se sale de la pantalla, cancela el cierre pendiente
  useEffect(() => () => window.clearTimeout(esperaCierre.current), [])

  // El aviso verde se quita solo
  useEffect(() => {
    if (!aviso) return
    const espera = window.setTimeout(() => setAviso(null), DURACION_AVISO_MS)
    return () => window.clearTimeout(espera)
  }, [aviso])

  const cerrarModal = useCallback((): void => setSeleccionado(null), [])

  // Tras registrar: espera un momento, cierra el modal, avisa y recarga la lista
  function alRegistrar(reporteId: string, puntos: number): void {
    window.clearTimeout(esperaCierre.current)
    esperaCierre.current = window.setTimeout(() => {
      // Solo cierra este modal, por si ya se abrió el de otro reporte
      setSeleccionado((actual) => (actual?.id === reporteId ? null : actual))
      setAviso({ puntos })
      cargar()
    }, ESPERA_CIERRE_MS)
  }

  return (
    <section>
      {/* Encabezado: título y total a la izquierda, botón a la derecha */}
      <header className="lista-encabezado">
        <div>
          <h1>Reportes pendientes</h1>
          <p>{total} por recoger</p>
        </div>
        <button onClick={cargar} disabled={cargando}>
          {cargando ? 'Cargando...' : 'Actualizar'}
        </button>
      </header>

      {/* Mensajes: error o lista vacía */}
      {error && <div className="lista-error">{error}</div>}

      {!error && !cargando && reportes.length === 0 && (
        <p className="lista-vacio">No hay reportes pendientes por ahora.</p>
      )}

      {/* Aviso de recolección registrada */}
      {aviso && (
        <p className="pendientes-aviso" role="status">
          Recolección registrada: se generaron {aviso.puntos} puntos.
        </p>
      )}

      {/* Tabla de reportes */}
      {reportes.length > 0 && (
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
            {reportes.map((r) => (
              <tr key={r.id}>
                <td>
                  <img
                    className="pendientes-foto"
                    src={urlFoto(r.fotoUrl)}
                    alt={`Reporte de ${r.materialNombre}`}
                  />
                </td>
                <td>{r.materialNombre}</td>
                <td>{r.barrioNombre}</td>
                <td>{r.descripcion ?? '—'}</td>
                <td>
                  {r.latitud !== null && r.longitud !== null
                    ? `${r.latitud.toFixed(4)}, ${r.longitud.toFixed(4)}`
                    : '—'}
                </td>
                <td>{new Date(r.fechaCreacion).toLocaleString('es-CO')}</td>
                <td>
                  <button className="pendientes-registrar" onClick={() => setSeleccionado(r)}>
                    Registrar recolección
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {/* Modal para registrar la recolección del reporte elegido */}
      {seleccionado && (
        <ModalRecoleccion
          key={seleccionado.id}
          reporte={seleccionado}
          onCerrar={cerrarModal}
          onRegistrado={(puntos) => alRegistrar(seleccionado.id, puntos)}
        />
      )}
    </section>
  )
}
