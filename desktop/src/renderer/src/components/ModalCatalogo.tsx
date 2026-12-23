import { useRef, useState, type ChangeEvent } from 'react'
import type { Barrio, DatosCatalogo } from '../services/api'
import ModalConfirmar from './ModalConfirmar'

export interface CampoCatalogo<T> {
  clave: Exclude<keyof T, 'id' | 'activo'> & string
  etiqueta: string
  tipo: 'texto' | 'parrafo' | 'entero' // "parrafo" es un cuadro de varias líneas
  maximo: number // caracteres si es texto, valor si es entero
  opcional?: boolean // puede quedar vacío (solo textos)
  notaEdicion?: string // aclaración que se muestra solo al editar
}

interface Props<T> {
  titulo: string
  campos: CampoCatalogo<T>[]
  elemento?: T // si falta, se está creando
  onGuardar: (datos: DatosCatalogo) => Promise<void>
  onCerrar: () => void
}

// Mismas reglas que el backend; '' significa que el campo es válido
function errorDeCampo<T>({ tipo, maximo, opcional }: CampoCatalogo<T>, texto: string): string {
  if (tipo === 'entero') {
    const valido = /^\d+$/.test(texto) && Number(texto) >= 1 && Number(texto) <= maximo
    const tope = maximo.toLocaleString('es-CO')
    return valido ? '' : `Escribe un número entero de 1 a ${tope}, sin puntos ni comas.`
  }
  if (!texto) return opcional ? '' : 'Este campo es obligatorio.'
  return texto.length > maximo ? `No puede superar ${maximo} caracteres.` : ''
}

// Modal para crear o editar; los campos salen de la configuración
export default function ModalCatalogo<T extends Barrio>({
  titulo,
  campos,
  elemento,
  onGuardar,
  onCerrar
}: Props<T>): React.JSX.Element {
  const [textos, setTextos] = useState<Record<string, string>>(() =>
    Object.fromEntries(campos.map((c) => [c.clave, String(elemento?.[c.clave] ?? '')]))
  )
  const [errores, setErrores] = useState<Record<string, string>>({})
  const primerCampo = useRef<HTMLInputElement>(null)

  // Al crear van todos los campos; al editar, solo los que cambiaron
  const datos: DatosCatalogo = {}
  for (const { clave, tipo } of campos) {
    const texto = textos[clave].trim()
    const valor = tipo === 'entero' ? Number(texto) : texto
    // Un dato vacío llega como null y en el campo se ve como ''
    if (!elemento || valor !== (elemento[clave] ?? '')) datos[clave] = valor
  }

  function validar(): boolean {
    const nuevos = Object.fromEntries(
      campos.map((c) => [c.clave, errorDeCampo(c, textos[c.clave].trim())])
    )
    setErrores(nuevos)
    const conError = campos.find((c) => nuevos[c.clave])
    if (conError) document.getElementById(`catalogo-${conError.clave}`)?.focus()
    return !conError
  }

  return (
    <ModalConfirmar
      titulo={titulo}
      textoBoton={elemento ? 'Guardar' : 'Crear'}
      textoEnviando={elemento ? 'Guardando...' : 'Creando...'}
      bloqueado={Object.keys(datos).length === 0}
      primerCampo={primerCampo}
      validar={validar}
      onConfirmar={() => onGuardar(datos)}
      onCancelar={onCerrar}
    >
      {campos.map((c, i) => {
        const id = `catalogo-${c.clave}`
        const error = errores[c.clave]
        const nota = elemento && c.notaEdicion
        // Propiedades iguales para el campo de una línea y el de varias
        const comunes = {
          id,
          value: textos[c.clave],
          onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>): void =>
            setTextos({ ...textos, [c.clave]: e.target.value }),
          'aria-invalid': Boolean(error),
          'aria-describedby': error ? `${id}-error` : nota ? `${id}-nota` : undefined
        }
        return (
          <div key={c.clave} className="modal-campo">
            <label htmlFor={id}>{c.etiqueta}</label>
            {c.tipo === 'parrafo' ? (
              <textarea {...comunes} rows={3} />
            ) : (
              <input
                {...comunes}
                ref={i === 0 ? primerCampo : undefined}
                type="text"
                inputMode={c.tipo === 'entero' ? 'numeric' : undefined}
                autoComplete="off"
              />
            )}
            {error && (
              <p id={`${id}-error`} className="modal-error-campo" role="alert">
                {error}
              </p>
            )}
            {nota && (
              <p id={`${id}-nota`} className="modal-nota">
                {nota}
              </p>
            )}
          </div>
        )
      })}
    </ModalConfirmar>
  )
}
