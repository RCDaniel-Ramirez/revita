import { useState, type FormEvent } from 'react'
import { login, ApiError, type Usuario } from '../services/api'
import CampoContrasena from '../components/CampoContrasena'
import LogoRevita from '../components/LogoRevita'
import './login.css'

interface Props {
  onLogin: (usuario: Usuario, accessToken: string) => void
}

export default function Login({ onLogin }: Props): React.JSX.Element {
  const [correo, setCorreo] = useState('')
  const [password, setPassword] = useState('')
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

          <CampoContrasena id="password" valor={password} onCambio={setPassword} required />

          {error && <div className="login-error">{error}</div>}

          <button type="submit" disabled={cargando}>
            {cargando ? 'Ingresando...' : 'Ingresar'}
          </button>
        </form>
      </section>
    </main>
  )
}
