import { useState } from 'react'
import Login from './pages/Login'
import { setAccessToken, type Usuario } from './services/api'

function App(): React.JSX.Element {
  const [usuario, setUsuario] = useState<Usuario | null>(null)

  if (!usuario) {
    return (
      <Login
        onLogin={(u, token) => {
          setAccessToken(token)
          setUsuario(u)
        }}
      />
    )
  }

  return (
    <main style={{ padding: 32 }}>
      <h1>Hola, {usuario.nombre}</h1>
      <p>Rol: {usuario.rol}</p>
      <button
        onClick={() => {
          setAccessToken(null)
          setUsuario(null)
        }}
      >
        Cerrar sesión
      </button>
    </main>
  )
}

export default App
