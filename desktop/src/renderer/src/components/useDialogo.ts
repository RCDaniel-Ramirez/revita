import { useEffect, useLayoutEffect, type RefObject } from 'react'

// Comportamiento común de los modales: apertura, foco y cierre con Escape
export function useDialogo(
  dialogo: RefObject<HTMLDialogElement | null>,
  primerCampo: RefObject<HTMLInputElement | null>,
  enviando: boolean,
  onCerrar: () => void
): void {
  // Al abrir: showModal() bloquea lo de atrás y el foco va al primer campo.
  // Al cerrar: close() devuelve el foco al botón que abrió el modal.
  useLayoutEffect(() => {
    const elemento = dialogo.current
    elemento?.showModal()
    primerCampo.current?.focus()
    return () => elemento?.close()
  }, [dialogo, primerCampo])

  // Escape cierra el modal, salvo mientras se envía
  useEffect(() => {
    function alPresionar(e: KeyboardEvent): void {
      if (e.key !== 'Escape') return
      e.preventDefault()
      if (!enviando) onCerrar()
    }
    document.addEventListener('keydown', alPresionar)
    return () => document.removeEventListener('keydown', alPresionar)
  }, [enviando, onCerrar])
}
