import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { ApiError, registrarRecoleccion, urlFoto, type ReportePendiente } from '../services/api'
import './modal.css'

interface Props {
  reporte: ReportePendiente
  onCerrar: () => void
  onRegistrado: (puntos: number) => void
}

const PESO_MAXIMO = 10000

// Revisa el peso escrito: devuelve un mensaje de error, o '' si es válido
function errorDePeso(texto: string): string {
  if (!/^\d+([.,]\d+)?$/.test(texto)) return 'Escribe un número válido, por ejemplo 2,5.'
  if (/[.,]\d{3,}$/.test(texto)) return 'El peso admite como máximo 2 decimales.'
  const peso = aNumero(texto)
  if (peso <= 0) return 'El peso debe ser mayor que 0.'
  if (peso > PESO_MAXIMO) return `El peso máximo es ${PESO_MAXIMO} kg.`
  return ''
}

// Acepta coma o punto decimal
function aNumero(texto: string): number {
  return Number(texto.replace(',', '.'))
}

export default function ModalRecoleccion({
  reporte,
  onCerrar,
  onRegistrado
}: Props): React.JSX.Element {
  const [peso, setPeso] = useState('')
  const [errorPeso, setErrorPeso] = useState('')
  const [errorApi, setErrorApi] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [puntos, setPuntos] = useState<number | null>(null)
  const dialogo = useRef<HTMLDialogElement>(null)
  const campoPeso = useRef<HTMLInputElement>(null)

  // Al abrir: showModal() bloquea lo de atrás y el foco va al peso.
  // Al cerrar: close() devuelve el foco al botón que abrió el modal.
  useLayoutEffect(() => {
    const elemento = dialogo.current
    elemento?.showModal()
    campoPeso.current?.focus()
    return () => elemento?.close()
  }, [])

  // Escape cierra el modal, salvo mientras se envía
  useEffect(() => {
    function alPresionar(e: KeyboardEvent): void {
      if (e.key !== 'Escape') return
      e.preventDefault()
      if (!enviando) onCerrar()
    }
    document.addEventListener('keydown', alPresionar)
    return () => document.removeEventListener('keydown', alPresionar)
  }, [enviando, onCerrar])

  // Valida el peso y, si está bien, registra la recolección
  async function handleSubmit(e: FormEvent): Promise<void> {
    e.preventDefault()
    const texto = peso.trim()
    const mensaje = errorDePeso(texto)
    setErrorPeso(mensaje)
    setErrorApi('')
    if (mensaje) {
      campoPeso.current?.focus()
      return
    }

    setEnviando(true)
    try {
      const recoleccion = await registrarRecoleccion(reporte.id, aNumero(texto))
      setPuntos(recoleccion.puntosGenerados)
      onRegistrado(recoleccion.puntosGenerados)
    } catch (err) {
      setErrorApi(err instanceof ApiError ? err.message : 'Error inesperado')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <dialog
      ref={dialogo}
      className="modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-titulo"
      // Clic en el fondo: el evento llega al propio <dialog>, no a su contenido
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !enviando) onCerrar()
      }}
    >
      <form className="modal-tarjeta" onSubmit={handleSubmit} noValidate>
        <h2 id="modal-titulo">Registrar recolección</h2>

        {/* Datos del reporte */}
        <div className="modal-reporte">
          <img src={urlFoto(reporte.fotoUrl)} alt={`Reporte de ${reporte.materialNombre}`} />
          <div>
            <p className="modal-material">{reporte.materialNombre}</p>
            <p>{reporte.barrioNombre}</p>
            <p>{reporte.descripcion ?? 'Sin descripción'}</p>
          </div>
        </div>

        {puntos !== null ? (
          // Registro exitoso
          <p className="modal-exito" role="status">
            Listo: se generaron {puntos} puntos
          </p>
        ) : (
          <>
            {/* Peso y su error de validación */}
            <div className="modal-campo">
              <label htmlFor="peso">Peso (kg)</label>
              <input
                id="peso"
                ref={campoPeso}
                type="text"
                inputMode="decimal"
                autoComplete="off"
                value={peso}
                onChange={(e) => setPeso(e.target.value)}
                readOnly={enviando}
                aria-invalid={errorPeso !== ''}
                aria-describedby={errorPeso ? 'peso-error' : undefined}
              />
              {errorPeso && (
                <p id="peso-error" className="modal-error-peso" role="alert">
                  {errorPeso}
                </p>
              )}
            </div>

            {/* Error que devuelve la API */}
            {errorApi && (
              <p className="modal-error-api" role="alert">
                {errorApi}
              </p>
            )}

            {/* Botones */}
            <div className="modal-acciones">
              <button type="button" className="secundario" onClick={onCerrar} disabled={enviando}>
                Cancelar
              </button>
              <button type="submit" disabled={enviando}>
                {enviando ? 'Registrando...' : 'Registrar'}
              </button>
            </div>
          </>
        )}
      </form>
    </dialog>
  )
}
