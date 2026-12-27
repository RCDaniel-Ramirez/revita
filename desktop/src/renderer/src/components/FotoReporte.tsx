import { useState } from 'react'
import { urlFoto } from '../services/api'
import './foto-reporte.css'

interface Props {
  fotoUrl: string | null // la foto del reporte es opcional
  alt: string
  className: string // define el tamaño
}

// Foto de un reporte; si no tiene o no se puede cargar, muestra un recuadro con texto
export default function FotoReporte({ fotoUrl, alt, className }: Props): React.JSX.Element {
  const [fallo, setFallo] = useState(false)

  if (!fotoUrl || fallo) {
    return (
      <div className={`foto-vacia ${className}`}>{fotoUrl ? 'Foto no disponible' : 'Sin foto'}</div>
    )
  }
  return (
    <img className={className} src={urlFoto(fotoUrl)} alt={alt} onError={() => setFallo(true)} />
  )
}
