import { useEffect, useState } from 'react'
import { ApiError, type Listado, type Paginacion } from '../services/api'

const POR_PAGINA = 20
const DURACION_AVISO_MS = 5000 // tiempo que se ve el aviso verde

// Lo que necesita la vista del listado, sin importar qué se lista
export interface EstadoListado {
  total: number
  vacio: boolean
  cargando: boolean
  error: string
  aviso: string
  page: number
  totalPaginas: number
  irA: (page: number) => void
  recargar: () => void
}

interface ResultadoListado<T, F> extends EstadoListado {
  items: T[]
  filtros: F
  filtrar: (cambios: Partial<F>) => void
  avisarYRecargar: (texto: string) => void
}

// Carga una lista paginada con filtros. "pedir" debe ser estable entre renders
export function useListado<T, F extends object>(
  pedir: (consulta: F & Paginacion) => Promise<Listado<T>>,
  filtrosIniciales: F
): ResultadoListado<T, F> {
  const [items, setItems] = useState<T[]>([])
  const [total, setTotal] = useState(0)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [consulta, setConsulta] = useState({ filtros: filtrosIniciales, page: 1 })
  // Aviso verde de la última acción exitosa
  const [aviso, setAviso] = useState<{ texto: string } | null>(null)

  // Pide la lista al abrir la pantalla y cada vez que cambia la consulta.
  // El estado solo cambia después del await ("cargando" ya empieza en true).
  useEffect(() => {
    let vigente = true // pasa a false si se sale de la pantalla o empieza otra carga

    async function traerLista(): Promise<void> {
      try {
        const data = await pedir({ ...consulta.filtros, page: consulta.page, limit: POR_PAGINA })
        if (!vigente) return
        // Si la página quedó vacía tras un cambio, va a la última que exista
        if (data.items.length === 0 && consulta.page > 1) {
          const ultima = Math.max(1, Math.ceil(data.total / POR_PAGINA))
          setConsulta((actual) => ({ ...actual, page: Math.min(ultima, actual.page - 1) }))
          return
        }
        setItems(data.items)
        setTotal(data.total)
      } catch (err) {
        if (!vigente) return
        setError(err instanceof ApiError ? err.message : 'Error inesperado')
      }
      setCargando(false)
    }

    void traerLista()
    return () => {
      vigente = false
    }
  }, [pedir, consulta])

  // El aviso verde se quita solo
  useEffect(() => {
    if (!aviso) return
    const espera = window.setTimeout(() => setAviso(null), DURACION_AVISO_MS)
    return () => window.clearTimeout(espera)
  }, [aviso])

  // Vuelve a pedir la lista; sin cambios, solo recarga
  function consultar(cambios: Partial<typeof consulta> = {}): void {
    setCargando(true)
    setError('')
    setConsulta((actual) => ({ ...actual, ...cambios }))
  }

  return {
    items,
    total,
    vacio: items.length === 0,
    cargando,
    error,
    aviso: aviso?.texto ?? '',
    page: consulta.page,
    totalPaginas: Math.max(1, Math.ceil(total / POR_PAGINA)),
    filtros: consulta.filtros,
    irA: (page) => consultar({ page }),
    recargar: () => consultar(),
    // Al cambiar un filtro se vuelve a la página 1
    filtrar: (cambios) => consultar({ filtros: { ...consulta.filtros, ...cambios }, page: 1 }),
    avisarYRecargar: (texto) => {
      setAviso({ texto })
      consultar()
    }
  }
}
