import CatalogoAdmin, { type ConfigCatalogo } from '../components/CatalogoAdmin'
import type { Recompensa } from '../services/api'

const CONFIG: ConfigCatalogo<Recompensa> = {
  recurso: 'recompensas',
  titulo: 'Recompensas',
  singular: 'recompensa',
  femenino: true,
  columnas: [
    { titulo: 'Nombre', valor: (r) => r.nombre },
    {
      titulo: 'Descripción',
      // Al pasar el mouse se ve el texto completo
      valor: (r) => (
        <span className="tabla-descripcion" title={r.descripcion ?? undefined}>
          {r.descripcion ?? '—'}
        </span>
      )
    },
    { titulo: 'Costo en puntos', valor: (r) => r.costoPuntos.toLocaleString('es-CO') }
  ],
  campos: [
    { clave: 'nombre', etiqueta: 'Nombre', tipo: 'texto', maximo: 120 },
    {
      clave: 'descripcion',
      etiqueta: 'Descripción (opcional)',
      tipo: 'parrafo',
      maximo: 500,
      opcional: true
    },
    {
      clave: 'costoPuntos',
      etiqueta: 'Costo en puntos',
      tipo: 'entero',
      maximo: 1_000_000,
      notaEdicion: 'El cambio aplica a los próximos canjes; los ya hechos conservan sus puntos.'
    }
  ],
  avisoDesactivar: 'No se podrá canjear mientras esté inactiva. El historial de canjes se conserva.'
}

export default function Recompensas(): React.JSX.Element {
  return <CatalogoAdmin config={CONFIG} />
}
