import { useRef, useState } from 'react'
import { NOMBRES_ROL } from '../roles'
import type { Rol, UsuarioPublico } from '../services/api'
import ModalConfirmar from './ModalConfirmar'

interface Props {
  usuario: UsuarioPublico
  onGuardar: (rol: Rol) => Promise<void>
  onCerrar: () => void
}

// Modal de confirmación con un selector de rol
export default function ModalCambiarRol({
  usuario,
  onGuardar,
  onCerrar
}: Props): React.JSX.Element {
  const [rol, setRol] = useState<Rol>(usuario.rol)
  const selector = useRef<HTMLSelectElement>(null)

  return (
    <ModalConfirmar
      titulo="Cambiar rol"
      textoBoton="Guardar"
      textoEnviando="Guardando..."
      bloqueado={rol === usuario.rol}
      primerCampo={selector}
      onConfirmar={() => onGuardar(rol)}
      onCancelar={onCerrar}
    >
      <div className="modal-mensaje">
        <p className="modal-destacado">{usuario.nombre}</p>
        <p>{usuario.correo}</p>
      </div>

      <div className="modal-campo">
        <label htmlFor="cambiar-rol">Rol</label>
        <select
          id="cambiar-rol"
          ref={selector}
          value={rol}
          onChange={(e) => setRol(e.target.value as Rol)}
          aria-describedby="cambiar-rol-nota"
        >
          {Object.entries(NOMBRES_ROL).map(([valor, nombre]) => (
            <option key={valor} value={valor}>
              {nombre}
            </option>
          ))}
        </select>
        <p id="cambiar-rol-nota" className="modal-nota">
          Al cambiar el rol se cierran las sesiones abiertas de este usuario.
        </p>
      </div>
    </ModalConfirmar>
  )
}
