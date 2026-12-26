import { forwardRef, useId } from 'react';
import type { SelectHTMLAttributes } from 'react';
import { Icono, type NombreIcono } from './iconos';

/** Selector nativo estilizado (web/DISENO.md §5.3). */

export interface OpcionSelector {
  valor: string;
  etiqueta: string;
  deshabilitada?: boolean;
}

export interface PropsSelector
  extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'children' | 'className' | 'id'> {
  id?: string;
  etiqueta: string;
  opciones: OpcionSelector[];
  /** Opción inicial con `value=""`; por defecto "Seleccione…". */
  textoInicial?: string;
  ayuda?: string;
  error?: string;
  etiquetaOculta?: boolean;
  /** Icono decorativo opcional a la izquierda del selector (p. ej. `filtro`). */
  icono?: NombreIcono;
  cargando?: boolean;
  textoCargando?: string;
  className?: string;
}

function clasesSelector(tieneError: boolean): string {
  const borde = tieneError
    ? 'border-error bg-error-suave hover:border-error focus:border-error'
    : 'border-borde-control bg-superficie hover:border-tinta-suave focus:border-tinta';
  return `w-full min-h-11 appearance-none rounded-sm border px-3 py-2 pr-10 text-cuerpo text-tinta transition-colors duration-corta focus:border-tinta disabled:cursor-not-allowed disabled:bg-superficie-receso disabled:text-tinta-tenue ${borde}`;
}

export const Selector = forwardRef<HTMLSelectElement, PropsSelector>(function Selector(
  {
    etiqueta,
    opciones,
    textoInicial = 'Seleccione…',
    ayuda,
    error,
    etiquetaOculta = false,
    icono,
    cargando = false,
    textoCargando = 'Cargando…',
    className,
    id,
    disabled,
    'aria-describedby': ariaDescritaExterna,
    ...resto
  },
  ref,
) {
  const idGenerado = useId();
  const idControl = id ?? idGenerado;
  const idAyuda = ayuda ? `${idControl}-ayuda` : undefined;
  const idError = error ? `${idControl}-error` : undefined;
  const descrita =
    [ariaDescritaExterna, idAyuda, idError].filter(Boolean).join(' ') || undefined;

  return (
    <div className={className}>
      <label
        htmlFor={idControl}
        className={
          etiquetaOculta ? 'sr-only' : 'mb-1.5 block text-cuerpo-sm font-semibold text-tinta'
        }
      >
        {etiqueta}
      </label>
      <div className="relative">
        {icono ? (
          <Icono
            nombre={icono}
            tamano={20}
            className="pointer-events-none absolute left-3 top-1/2 z-10 -translate-y-1/2 text-tinta-suave"
          />
        ) : null}
        <select
          {...resto}
          ref={ref}
          id={idControl}
          disabled={disabled || cargando}
          className={`${clasesSelector(Boolean(error))}${icono ? ' pl-10' : ''}`}
          aria-invalid={error ? true : undefined}
          aria-describedby={descrita}
        >
          {cargando ? (
            <option value="">{textoCargando}</option>
          ) : (
            <>
              <option value="">{textoInicial}</option>
              {opciones.map((opcion) => (
                <option
                  key={opcion.valor}
                  value={opcion.valor}
                  disabled={opcion.deshabilitada}
                >
                  {opcion.etiqueta}
                </option>
              ))}
            </>
          )}
        </select>
        <Icono
          nombre="chevron-abajo"
          tamano={20}
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-tinta-suave"
        />
      </div>
      {idAyuda && ayuda ? (
        <p id={idAyuda} className="mt-1.5 text-cuerpo-sm text-tinta-tenue">
          {ayuda}
        </p>
      ) : null}
      {idError && error ? (
        <p id={idError} className="mt-1.5 flex items-start gap-1.5 text-cuerpo-sm text-error">
          <Icono nombre="error" tamano={16} className="mt-0.5" />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
});
