import { useState, type FormEvent } from 'react'
import { login, ApiError, type Usuario } from '../services/api'
import LogoRevita from '../components/LogoRevita'
import './login.css'

interface Props {
  onLogin: (usuario: Usuario, accessToken: string) => void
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

export default function Login({ onLogin }: Props): React.JSX.Element {
  const [correo, setCorreo] = useState('')
  const [password, setPassword] = useState('')
  // La contraseña siempre empieza oculta
  const [verPassword, setVerPassword] = useState(false)
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)

  async function handleSubmit(e: FormEvent): Promise<void> {
    e.preventDefault()
    setError('')
    setCargando(true)
    try {
      const { usuario, accessToken } = await login(correo.trim(), password)
      if (usuario.rol === 'CIUDADANO') {
        setError('Esta aplicación es solo para gestores y administradores.')
        return
      }
      onLogin(usuario, accessToken)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error inesperado')
    } finally {
      setCargando(false)
    }
  }

  return (
    <main className="login">
      {/* Mitad izquierda: marca (los círculos de adorno están en el CSS) */}
      <section className="login-marca">
        <LogoRevita className="login-logo" />
        <p className="login-nombre">
          Re<span>Vita</span>
        </p>
        <p className="login-eslogan">Tu barrio recicla, tu barrio gana.</p>
      </section>

      {/* Mitad derecha: formulario de ingreso */}
      <section className="login-panel">
        <form className="login-form" onSubmit={handleSubmit}>
          <h1>Panel de gestión</h1>
          <p className="login-ayuda">Ingresa con tu cuenta de gestor o administrador</p>

          <label>
            Correo
            <input
              type="email"
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              required
            />
          </label>

          {/* Contraseña: el botón va fuera del label para no mezclar sus textos */}
          <div className="login-campo">
            <label htmlFor="password">Contraseña</label>
            <div className="login-clave">
              <input
                id="password"
                type={verPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              {/* type="button" evita que envíe el formulario */}
              <button
                type="button"
                className="login-ojo"
                onClick={() => setVerPassword(!verPassword)}
                aria-label={verPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                title={verPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              >
                <IconoOjo tachado={verPassword} />
              </button>
            </div>
          </div>

          {error && <div className="login-error">{error}</div>}

          <button type="submit" disabled={cargando}>
            {cargando ? 'Ingresando...' : 'Ingresar'}
          </button>
        </form>
      </section>
    </main>
  )
}
