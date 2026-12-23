import { useEffect, useRef, useState, type FormEvent, type ReactNode, type RefObject } from 'react'
import { ApiError } from '../services/api'
import { useDialogo } from './useDialogo'
import './modal.css'

interface Props {
  titulo: string
  mensaje?: string
  textoBoton: string
  textoEnviando: string
  onConfirmar: () => Promise<void> // si falla, el error se muestra aquí mismo
  onCancelar: () => void
  bloqueado?: boolean // impide confirmar (por ejemplo, si no hay cambios)
  validar?: () => boolean // revisa los campos antes de enviar
  primerCampo?: RefObject<HTMLElement | null> // recibe el foco; si falta, va a Cancelar
  children?: ReactNode // campos extra
}

// Modal que pide confirmar una acción antes de ejecutarla
export default function ModalConfirmar({
  titulo,
  mensaje,
  textoBoton,
  textoEnviando,
  onConfirmar,
  onCancelar,
  bloqueado = false,
  validar,
  primerCampo,
  children
}: Props): React.JSX.Element {
  const [enviando, setEnviando] = useState(false)
  const [errorApi, setErrorApi] = useState('')
  const dialogo = useRef<HTMLDialogElement>(null)
  const botonCancelar = useRef<HTMLButtonElement>(null)

  const conFoco = primerCampo ?? botonCancelar

  useDialogo(dialogo, conFoco, enviando, onCancelar)

  // Al enviar se deshabilita todo y se pierde el foco: si falla, lo devuelve
  useEffect(() => {
    if (errorApi) conFoco.current?.focus()
  }, [errorApi, conFoco])

  async function handleSubmit(e: FormEvent): Promise<void> {
    e.preventDefault()
    if (enviando || bloqueado) return
    setErrorApi('')
    if (validar && !validar()) return
    setEnviando(true)
    try {
      await onConfirmar()
    } catch (err) {
      setErrorApi(err instanceof ApiError ? err.message : 'Error inesperado')
      setEnviando(false)
    }
  }

  return (
    <dialog
      ref={dialogo}
      className="modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-confirmar-titulo"
      aria-describedby={mensaje ? 'modal-confirmar-mensaje' : undefined}
      // Clic en el fondo: el evento llega al propio <dialog>, no a su contenido
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !enviando) onCancelar()
      }}
    >
      <form className="modal-tarjeta" onSubmit={handleSubmit}>
        <h2 id="modal-confirmar-titulo">{titulo}</h2>
        {mensaje && (
          <p id="modal-confirmar-mensaje" className="modal-mensaje">
            {mensaje}
          </p>
        )}

        {/* El fieldset deshabilita todos los campos mientras se envía */}
        {children && (
          <fieldset className="modal-campos" disabled={enviando}>
            {children}
          </fieldset>
        )}

        {/* Error que devuelve la API */}
        {errorApi && (
          <p className="modal-error-api" role="alert">
            {errorApi}
          </p>
        )}

        {/* Botones */}
        <div className="modal-acciones">
          <button
            ref={botonCancelar}
            type="button"
            className="secundario"
            onClick={onCancelar}
            disabled={enviando}
          >
            Cancelar
          </button>
          <button type="submit" disabled={enviando || bloqueado}>
            {enviando ? textoEnviando : textoBoton}
          </button>
        </div>
      </form>
    </dialog>
  )
}
