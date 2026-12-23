import CatalogoAdmin, { type ConfigCatalogo } from '../components/CatalogoAdmin'
import type { Material } from '../services/api'

const CONFIG: ConfigCatalogo<Material> = {
  recurso: 'materiales',
  titulo: 'Materiales',
  singular: 'material',
  columnas: [
    { titulo: 'Nombre', valor: (m) => m.nombre },
    { titulo: 'Puntos por kilo', valor: (m) => m.puntosPorKilo.toLocaleString('es-CO') }
  ],
  campos: [
    { clave: 'nombre', etiqueta: 'Nombre', tipo: 'texto', maximo: 80 },
    {
      clave: 'puntosPorKilo',
      etiqueta: 'Puntos por kilo',
      tipo: 'entero',
      maximo: 1_000_000,
      notaEdicion:
        'El cambio aplica a las próximas recolecciones; las ya registradas conservan sus puntos.'
    }
  ],
  avisoDesactivar:
    'No se podrá elegir en reportes nuevos. Los reportes ya creados todavía se pueden recoger.'
}

export default function Materiales(): React.JSX.Element {
  return <CatalogoAdmin config={CONFIG} />
}
