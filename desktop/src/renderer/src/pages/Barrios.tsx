import CatalogoAdmin, { type ConfigCatalogo } from '../components/CatalogoAdmin'
import type { Barrio } from '../services/api'

const CONFIG: ConfigCatalogo<Barrio> = {
  recurso: 'barrios',
  titulo: 'Barrios',
  singular: 'barrio',
  columnas: [{ titulo: 'Nombre', valor: (b) => b.nombre }],
  campos: [{ clave: 'nombre', etiqueta: 'Nombre', tipo: 'texto', maximo: 100 }],
  avisoDesactivar: 'No se podrá elegir en registros nuevos. El historial se conserva.'
}

export default function Barrios(): React.JSX.Element {
  return <CatalogoAdmin config={CONFIG} />
}
