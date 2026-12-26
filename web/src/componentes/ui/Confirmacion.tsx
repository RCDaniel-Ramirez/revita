import { useEffect, useId, useRef } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Boton } from './Boton';

/**
 * Diálogo modal de confirmación (web/DISENO.md §5.10).
 * - Panel con `role="dialog"`, `aria-modal="true"`, título y mensaje asociados.
 * - Foco inicial en "Cancelar" (acción segura), foco atrapado y retorno al
 *   disparador al cerrar.
 * - Se cierra con `Escape`, con clic en el fondo o con "Cancelar".
 */

export interface PropsConfirmacion {
  abierto: boolean;
  titulo: string;
  mensaje: ReactNode;
  textoConfirmar?: string;
  textoCancelar?: string;
  textoCargando?: string;
  variante?: 'primario' | 'peligro';
  cargando?: boolean;
  alConfirmar: () => void;
  alCerrar: () => void;
  /** Contenido extra dentro del panel (p. ej. un `Aviso` de error). */
  children?: ReactNode;
  className?: string;
}

const SELECTOR_ENFOCABLES = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

function obtenerEnfocables(contenedor: HTMLElement | null): HTMLElement[] {
  if (!contenedor) return [];
  return Array.from(contenedor.querySelectorAll<HTMLElement>(SELECTOR_ENFOCABLES)).filter(
    (elemento) =>
      !elemento.hasAttribute('disabled') &&
      elemento.getAttribute('aria-hidden') !== 'true',
  );
}

export function Confirmacion({
  abierto,
  titulo,
  mensaje,
  textoConfirmar = 'Confirmar',
  textoCancelar = 'Cancelar',
  textoCargando = 'Procesando…',
  variante = 'primario',
  cargando = false,
  alConfirmar,
  alCerrar,
  children,
  className,
}: PropsConfirmacion) {
  const idTitulo = useId();
  const idMensaje = useId();
  const panelRef = useRef<HTMLDivElement | null>(null);
  const botonCancelarRef = useRef<HTMLButtonElement | null>(null);
  const enfoquePrevioRef = useRef<HTMLElement | null>(null);
  const alCerrarRef = useRef(alCerrar);
  alCerrarRef.current = alCerrar;

  useEffect(() => {
    if (!abierto) return undefined;

    enfoquePrevioRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const overflowPrevio = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    botonCancelarRef.current?.focus();

    const alPulsarTecla = (evento: KeyboardEvent): void => {
      if (evento.key === 'Escape') {
        evento.preventDefault();
        alCerrarRef.current();
        return;
      }
      if (evento.key !== 'Tab') return;

      const enfocables = obtenerEnfocables(panelRef.current);
      if (enfocables.length === 0) {
        evento.preventDefault();
        panelRef.current?.focus();
        return;
      }
      const primero = enfocables[0];
      const ultimo = enfocables[enfocables.length - 1];
      if (!primero || !ultimo) return;

      const activo = document.activeElement;
      const dentroDelPanel =
        activo instanceof Node && panelRef.current?.contains(activo) === true;

      if (evento.shiftKey) {
        if (!dentroDelPanel || activo === primero) {
          evento.preventDefault();
          ultimo.focus();
        }
      } else if (!dentroDelPanel || activo === ultimo) {
        evento.preventDefault();
        primero.focus();
      }
    };

    document.addEventListener('keydown', alPulsarTecla);
    return () => {
      document.removeEventListener('keydown', alPulsarTecla);
      document.body.style.overflow = overflowPrevio;
      const previo = enfoquePrevioRef.current;
      if (previo && document.contains(previo)) previo.focus();
      enfoquePrevioRef.current = null;
    };
  }, [abierto]);

  if (!abierto) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[rgba(23,32,26,0.88)] p-4"
      onClick={(evento) => {
        if (evento.target === evento.currentTarget) alCerrar();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        aria-describedby={idMensaje}
        tabIndex={-1}
        className={`w-full max-w-md rounded border border-borde bg-superficie p-6 shadow-sm focus-visible:outline-anillo${className ? ` ${className}` : ''}`}
      >
        <h2 id={idTitulo} className="text-h2 text-tinta">
          {titulo}
        </h2>
        <div id={idMensaje} className="mt-2 text-cuerpo text-tinta-suave">
          {mensaje}
        </div>
        {children ? <div className="mt-4">{children}</div> : null}
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Boton
            ref={botonCancelarRef}
            variante="secundario"
            tamano="md"
            onClick={alCerrar}
            className="w-full sm:w-auto"
          >
            {textoCancelar}
          </Boton>
          <Boton
            variante={variante}
            tamano="md"
            cargando={cargando}
            textoCargando={textoCargando}
            onClick={alConfirmar}
            className="w-full sm:w-auto"
          >
            {textoConfirmar}
          </Boton>
        </div>
      </div>
    </div>,
    document.body,
  );
}
