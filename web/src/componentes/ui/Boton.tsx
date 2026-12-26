import { forwardRef } from 'react';
import type { ButtonHTMLAttributes } from 'react';
import { Icono, type NombreIcono } from './iconos';

/** Botón base (web/DISENO.md §5.1). Alturas táctiles: sm 36, md 44, lg 52 px. */

export type VarianteBoton = 'primario' | 'secundario' | 'fantasma' | 'peligro';
export type TamanoBoton = 'sm' | 'md' | 'lg';

const CLASES_BASE =
  'relative inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-sm border font-cuerpo text-boton transition-colors duration-corta focus-visible:outline-anillo disabled:cursor-not-allowed disabled:opacity-60 aria-disabled:cursor-not-allowed aria-disabled:opacity-60';

const CLASES_VARIANTE: Record<VarianteBoton, string> = {
  primario: 'border-transparent bg-acento text-tinta hover:bg-acento-fuerte',
  secundario:
    'border-borde-control bg-superficie text-tinta hover:bg-superficie-receso',
  fantasma: 'border-transparent bg-transparent text-tinta hover:bg-superficie-receso',
  peligro: 'border-error bg-error text-superficie hover:bg-error-fuerte',
};

const CLASES_TAMANO: Record<TamanoBoton, string> = {
  sm: 'min-h-9 px-3 text-boton',
  md: 'min-h-11 px-4 text-boton',
  lg: 'min-h-[52px] px-6 text-boton',
};

export interface OpcionesClasesBoton {
  variante?: VarianteBoton;
  tamano?: TamanoBoton;
  className?: string;
}

/**
 * Clases del botón para reutilizarlas en enlaces (`<Link>` / `<a>`) con el
 * mismo lenguaje visual sin anidar un `<button>` dentro de un enlace.
 */
export function clasesBoton({
  variante = 'primario',
  tamano = 'md',
  className,
}: OpcionesClasesBoton = {}): string {
  const clases = `${CLASES_BASE} ${CLASES_VARIANTE[variante]} ${CLASES_TAMANO[tamano]}`;
  return className ? `${clases} ${className}` : clases;
}

function Spinner() {
  return (
    <svg
      className="h-4 w-4 shrink-0 animate-spin motion-reduce:hidden"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5" strokeOpacity="0.25" />
      <path
        d="M21 12a9 9 0 0 0-9-9"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export interface PropsBoton extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: VarianteBoton;
  tamano?: TamanoBoton;
  icono?: NombreIcono;
  iconoDerecha?: NombreIcono;
  cargando?: boolean;
  /** Texto visible mientras `cargando` es `true` (p. ej. "Guardando…"). */
  textoCargando?: string;
}

export const Boton = forwardRef<HTMLButtonElement, PropsBoton>(function Boton(
  {
    variante = 'primario',
    tamano = 'md',
    icono,
    iconoDerecha,
    cargando = false,
    textoCargando = 'Cargando…',
    disabled,
    className,
    children,
    type = 'button',
    ...resto
  },
  ref,
) {
  const tamanoIcono = tamano === 'sm' ? 16 : 20;
  const contenido = (
    <>
      {icono ? <Icono nombre={icono} tamano={tamanoIcono} /> : null}
      {children}
      {iconoDerecha ? <Icono nombre={iconoDerecha} tamano={tamanoIcono} /> : null}
    </>
  );

  return (
    <button
      {...resto}
      ref={ref}
      type={type}
      className={clasesBoton({ variante, tamano, className })}
      disabled={disabled || cargando}
      aria-busy={cargando ? true : undefined}
    >
      {cargando ? (
        <>
          {/* Copia invisible: conserva el ancho del botón y evita saltos. */}
          <span className="invisible inline-flex items-center gap-2" aria-hidden="true">
            {contenido}
          </span>
          <span className="absolute inset-0 flex items-center justify-center gap-2 px-3">
            <Spinner />
            <span>{textoCargando}</span>
          </span>
        </>
      ) : (
        contenido
      )}
    </button>
  );
});
