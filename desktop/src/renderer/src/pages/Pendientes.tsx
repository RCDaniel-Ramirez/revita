import { useCallback, useEffect, useState } from 'react'
import { listarPendientes, urlFoto, ApiError, type ReportePendiente } from '../services/api'
import './pendientes.css'

export default function Pendientes(): React.JSX.Element {
  const [reportes, setReportes] = useState<ReportePendiente[]>([])
  const [total, setTotal] = useState(0)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  const cargar = useCallback(async (): Promise<void> => {
    setCargando(true)
    setError('')
    try {
      const data = await listarPendientes()
      setReportes(data.items)
      setTotal(data.total)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error inesperado')
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => {
    void cargar()
  }, [cargar])

  return (
    <section>
      {/* Encabezado: título y total a la izquierda, botón a la derecha */}
      <header className="pendientes-encabezado">
        <div>
          <h1>Reportes pendientes</h1>
          <p>{total} por recoger</p>
        </div>
        <button onClick={() => void cargar()} disabled={cargando}>
          {cargando ? 'Cargando...' : 'Actualizar'}
        </button>
      </header>

      {/* Mensajes: error o lista vacía */}
      {error && <div className="pendientes-error">{error}</div>}

      {!error && !cargando && reportes.length === 0 && (
        <p className="pendientes-vacio">No hay reportes pendientes por ahora.</p>
      )}

      {/* Tabla de reportes */}
      {reportes.length > 0 && (
        <table className="pendientes-tabla">
          <thead>
            <tr>
              <th>Foto</th>
              <th>Material</th>
              <th>Barrio</th>
              <th>Descripción</th>
              <th>Ubicación</th>
              <th>Fecha</th>
            </tr>
          </thead>
          <tbody>
            {reportes.map((r) => (
              <tr key={r.id}>
                <td>
                  <img src={urlFoto(r.fotoUrl)} alt={`Reporte de ${r.materialNombre}`} />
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
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}
