import { useState } from 'react'
import Layout from './components/Layout'
import Login from './pages/Login'
import Pendientes from './pages/Pendientes'
import { setAccessToken, type Usuario } from './services/api'

function App(): React.JSX.Element {
  const [usuario, setUsuario] = useState<Usuario | null>(null)

  function cerrarSesion(): void {
    setAccessToken(null)
    setUsuario(null)
  }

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

  // Con sesión iniciada, la pantalla va dentro del marco común
  return (
    <Layout nombreUsuario={usuario.nombre} rol={usuario.rol} onCerrarSesion={cerrarSesion}>
      <Pendientes />
    </Layout>
  )
}

export default App
