import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ETIQUETAS_ROL } from '../roles'
import {
  ApiError,
  crearUsuario,
  listarBarriosActivos,
  type Barrio,
  type RolInterno,
  type UsuarioPublico
} from '../services/api'
import CampoContrasena from './CampoContrasena'
import { useDialogo } from './useDialogo'
import './modal.css'

interface Props {
  onCerrar: () => void
  onCreado: (usuario: UsuarioPublico) => void
}

// Campos de texto que se validan, en el orden en que aparecen
const CAMPOS = ['nombre', 'correo', 'telefono', 'password'] as const
type Campo = (typeof CAMPOS)[number]
type Textos = Record<Campo, string>

const VACIO: Textos = { nombre: '', correo: '', telefono: '', password: '' }
const ROLES_INTERNOS: RolInterno[] = ['GESTOR', 'ADMIN']

// Mismas reglas que el backend; '' significa que el campo es válido
function validar({ nombre, correo, telefono, password }: Textos): Textos {
  const errores = { ...VACIO }

  if (nombre.length < 2) errores.nombre = 'El nombre debe tener al menos 2 caracteres.'
  else if (nombre.length > 120) errores.nombre = 'El nombre no puede superar 120 caracteres.'

  if (!correo) errores.correo = 'El correo es obligatorio.'
  else if (correo.length > 150) errores.correo = 'El correo no puede superar 150 caracteres.'
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo))
    errores.correo = 'El correo no tiene un formato válido.'

  if (!/^[0-9+\s-]{7,25}$/.test(telefono))
    errores.telefono = 'Usa de 7 a 25 caracteres: números, +, espacios o guiones.'

  if (password.length < 8) errores.password = 'La contraseña debe tener al menos 8 caracteres.'
  // El backend cuenta bytes: una tilde o un emoji ocupan más de uno
  else if (new TextEncoder().encode(password).length > 72)
    errores.password = 'La contraseña no puede superar 72 caracteres (tildes y emojis cuentan más).'
  else if (!/[A-Za-z]/.test(password))
    errores.password = 'La contraseña debe incluir al menos una letra.'
  else if (!/\d/.test(password)) errores.password = 'La contraseña debe incluir al menos un número.'

  return errores
}

export default function ModalUsuario({ onCerrar, onCreado }: Props): React.JSX.Element {
  // La contraseña solo vive aquí: al cerrar, el modal se desmonta y se borra
  const [textos, setTextos] = useState<Textos>(VACIO)
  const [rol, setRol] = useState<RolInterno>('GESTOR')
  const [barrioId, setBarrioId] = useState('') // '' = sin barrio
  const [barrios, setBarrios] = useState<Barrio[]>([])
  const [errorBarrios, setErrorBarrios] = useState(false)
  const [errores, setErrores] = useState<Textos>(VACIO)
  const [errorApi, setErrorApi] = useState('')
  const [enviando, setEnviando] = useState(false)
  const dialogo = useRef<HTMLDialogElement>(null)
  const campoNombre = useRef<HTMLInputElement>(null)

  useDialogo(dialogo, campoNombre, enviando, onCerrar)

  // Pide los barrios del selector al abrir
  useEffect(() => {
    let vigente = true // pasa a false si se cierra el modal

    async function traerBarrios(): Promise<void> {
      try {
        const items = await listarBarriosActivos()
        if (vigente) setBarrios(items)
      } catch {
        if (vigente) setErrorBarrios(true)
      }
    }

    void traerBarrios()
    return () => {
      vigente = false
    }
  }, [])

  function cambiar(campo: Campo, valor: string): void {
    setTextos((actual) => ({ ...actual, [campo]: valor }))
  }

  // Valida y, si todo está bien, crea el usuario
  async function handleSubmit(e: FormEvent): Promise<void> {
    e.preventDefault()
    if (enviando) return
    // La contraseña se envía tal cual, sin recortar espacios
    const datos: Textos = {
      nombre: textos.nombre.trim(),
      correo: textos.correo.trim(),
      telefono: textos.telefono.trim(),
      password: textos.password
    }
    const nuevosErrores = validar(datos)
    setErrores(nuevosErrores)
    setErrorApi('')
    const primerError = CAMPOS.find((campo) => nuevosErrores[campo])
    if (primerError) {
      document.getElementById(`usuario-${primerError}`)?.focus()
      return
    }

    setEnviando(true)
    try {
      const usuario = await crearUsuario({
        ...datos,
        rol,
        barrioId: barrioId ? Number(barrioId) : undefined
      })
      onCreado(usuario)
    } catch (err) {
      setErrorApi(err instanceof ApiError ? err.message : 'Error inesperado')
      setEnviando(false)
    }
  }

  // id del mensaje de error de un campo, solo si tiene error
  function idError(campo: Campo): string | undefined {
    return errores[campo] ? `usuario-${campo}-error` : undefined
  }

  // Mensaje de error que va debajo de un campo
  function mensajeError(campo: Campo): React.JSX.Element | null {
    if (!errores[campo]) return null
    return (
      <p id={idError(campo)} className="modal-error-campo" role="alert">
        {errores[campo]}
      </p>
    )
  }

  // Propiedades comunes de los campos de texto
  function propsCampo(campo: Campo): React.ComponentProps<'input'> {
    return {
      id: `usuario-${campo}`,
      value: textos[campo],
      onChange: (e) => cambiar(campo, e.target.value),
      readOnly: enviando,
      autoComplete: 'off',
      'aria-invalid': errores[campo] !== '',
      'aria-describedby': idError(campo)
    }
  }

  return (
    <dialog
      ref={dialogo}
      className="modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-usuario-titulo"
      // Clic en el fondo: el evento llega al propio <dialog>, no a su contenido
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !enviando) onCerrar()
      }}
    >
      <form className="modal-tarjeta" onSubmit={handleSubmit} noValidate>
        <h2 id="modal-usuario-titulo">Crear usuario</h2>

        <div className="modal-campo">
          <label htmlFor="usuario-nombre">Nombre</label>
          <input ref={campoNombre} type="text" {...propsCampo('nombre')} />
          {mensajeError('nombre')}
        </div>

        <div className="modal-campo">
          <label htmlFor="usuario-correo">Correo</label>
          <input type="email" {...propsCampo('correo')} />
          {mensajeError('correo')}
        </div>

        <div className="modal-campo">
          <label htmlFor="usuario-telefono">Teléfono</label>
          <input type="tel" {...propsCampo('telefono')} />
          {mensajeError('telefono')}
        </div>

        <div className="modal-campo">
          <CampoContrasena
            id="usuario-password"
            valor={textos.password}
            onCambio={(valor) => cambiar('password', valor)}
            bloqueado={enviando}
            autoComplete="new-password"
            idError={idError('password')}
          />
          {mensajeError('password')}
        </div>

        {/* Rol y barrio, uno al lado del otro */}
        <div className="modal-fila">
          <div className="modal-campo">
            <label htmlFor="usuario-rol">Rol</label>
            <select
              id="usuario-rol"
              value={rol}
              onChange={(e) => setRol(e.target.value as RolInterno)}
              disabled={enviando}
            >
              {ROLES_INTERNOS.map((r) => (
                <option key={r} value={r}>
                  {r === 'ADMIN' ? 'Administrador' : ETIQUETAS_ROL[r]}
                </option>
              ))}
            </select>
          </div>

          <div className="modal-campo">
            <label htmlFor="usuario-barrio">Barrio (opcional)</label>
            <select
              id="usuario-barrio"
              value={barrioId}
              onChange={(e) => setBarrioId(e.target.value)}
              disabled={enviando}
              aria-describedby={errorBarrios ? 'usuario-barrio-error' : undefined}
            >
              <option value="">Sin barrio</option>
              {barrios.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.nombre}
                </option>
              ))}
            </select>
            {errorBarrios && (
              <p id="usuario-barrio-error" className="modal-error-campo" role="alert">
                No se pudieron cargar los barrios.
              </p>
            )}
          </div>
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
            {enviando ? 'Creando...' : 'Crear usuario'}
          </button>
        </div>
      </form>
    </dialog>
  )
}
