import { useState } from 'react'
import './campo-contrasena.css'

interface Props {
  id: string
  valor: string
  onCambio: (valor: string) => void
  required?: boolean
  bloqueado?: boolean // mientras se envía el formulario
  autoComplete?: string
  idError?: string // id del mensaje de error, si lo hay
}

// Ícono de ojo; con tachado=true agrega la línea que lo cruza
function IconoOjo({ tachado }: { tachado: boolean }): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M2 12 C5 7 8 5 12 5 C16 5 19 7 22 12 C19 17 16 19 12 19 C8 19 5 17 2 12 Z" />
      <circle cx="12" cy="12" r="3" />
      {tachado && <path d="M4 4 L20 20" />}
    </svg>
  )
}

// Campo de contraseña con botón para mostrarla u ocultarla
export default function CampoContrasena({
  id,
  valor,
  onCambio,
  required,
  bloqueado,
  autoComplete,
  idError
}: Props): React.JSX.Element {
  // La contraseña siempre empieza oculta
  const [visible, setVisible] = useState(false)
  const textoBoton = visible ? 'Ocultar contraseña' : 'Mostrar contraseña'

  // El botón va fuera del label para no mezclar sus textos
  return (
    <div className="campo-contrasena">
      <label htmlFor={id}>Contraseña</label>
      <div className="campo-contrasena-caja">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          value={valor}
          onChange={(e) => onCambio(e.target.value)}
          required={required}
          readOnly={bloqueado}
          autoComplete={autoComplete}
          aria-invalid={idError ? true : undefined}
          aria-describedby={idError}
        />
        {/* type="button" evita que envíe el formulario */}
        <button
          type="button"
          className="campo-contrasena-ojo"
          onClick={() => setVisible(!visible)}
          disabled={bloqueado}
          aria-label={textoBoton}
          title={textoBoton}
        >
          <IconoOjo tachado={visible} />
        </button>
      </div>
    </div>
  )
}
