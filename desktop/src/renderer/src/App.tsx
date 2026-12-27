import { useState } from 'react'
import Layout from './components/Layout'
import Login from './pages/Login'
import { pantallasPara } from './pantallas'
import { abrirSesion, cerrarSesion, type Usuario } from './services/api'

function App(): React.JSX.Element {
  const [usuario, setUsuario] = useState<Usuario | null>(null)
  // Pantalla elegida en el menú (null = la primera permitida para el rol)
  const [pantallaId, setPantallaId] = useState<string | null>(null)

  // Mensaje del login cuando la sesión terminó sola
  const [avisoLogin, setAvisoLogin] = useState('')

  function volverAlLogin(aviso = ''): void {
    setUsuario(null)
    setPantallaId(null)
    setAvisoLogin(aviso)
  }

  if (!usuario) {
    return (
      <Login
        aviso={avisoLogin}
        onLogin={(u, tokens) => {
          abrirSesion(tokens, () => volverAlLogin('Tu sesión venció. Ingresa de nuevo.'))
          setUsuario(u)
        }}
      />
    )
  }

  // Solo se busca entre las pantallas del rol: así nunca se abre una no permitida
  const permitidas = pantallasPara(usuario.rol)
  const actual = permitidas.find((p) => p.id === pantallaId) ?? permitidas[0]

  // Con sesión iniciada, la pantalla va dentro del marco común
  return (
    <Layout
      nombreUsuario={usuario.nombre}
      rol={usuario.rol}
      menu={permitidas}
      pantallaActiva={actual?.id}
      onNavegar={setPantallaId}
      onCerrarSesion={() => {
        cerrarSesion()
        volverAlLogin()
      }}
    >
      {actual && <actual.componente usuarioId={usuario.id} />}
    </Layout>
  )
}

export default App
