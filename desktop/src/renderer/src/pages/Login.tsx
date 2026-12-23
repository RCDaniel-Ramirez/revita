import { useState, type FormEvent } from 'react'
import { login, ApiError, type Usuario } from '../services/api'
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
      <form className="login-card" onSubmit={handleSubmit}>
        <h1>ReVita</h1>
        <p>Panel del gestor</p>

        <label>
          Correo
          <input type="email" value={correo} onChange={(e) => setCorreo(e.target.value)} required />
        </label>

        <label>
          Contraseña
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>

        {error && <div className="login-error">{error}</div>}

        <button type="submit" disabled={cargando}>
          {cargando ? 'Ingresando...' : 'Ingresar'}
        </button>
      </form>
    </main>
  )
}
