import { useId } from 'react';
import type { BarrioTablero } from '../../api/tipos';
import { formatearKilosFilas, formatearRecolecciones } from '../../utilidades/formato';
import { BarraMateriales } from './BarraMateriales';

/**
 * Detalle del barrio seleccionado en el ranking (web/DISENO.md §6.2).
 * Se anuncia con `aria-live="polite"` al cambiar de barrio.
 */
export interface PropsDetalleBarrio {
  barrio: BarrioTablero;
}

export function DetalleBarrio({ barrio }: PropsDetalleBarrio) {
  const idTitulo = useId();

  return (
    <section
      aria-labelledby={idTitulo}
      aria-live="polite"
      className="rounded-sm border border-borde bg-superficie p-4 sm:p-6"
    >
      <h2
        id={idTitulo}
        className="font-cuerpo text-etiqueta uppercase text-tinta-tenue"
      >
        Detalle del barrio
      </h2>
      <h3 className="mt-1 text-h3 text-tinta">{barrio.barrio}</h3>
      <p className="mt-2 text-cuerpo-sm tabular-nums text-tinta-suave">
        {formatearRecolecciones(barrio.totalRecolecciones)} ·{' '}
        {formatearKilosFilas(barrio.totalKilos)} en total
      </p>
      <p className="mt-4 text-cuerpo-sm text-tinta-suave">Por material:</p>
      <BarraMateriales
        materiales={barrio.materiales}
        totalKilos={barrio.totalKilos}
      />
      <p className="mt-4 border-t border-borde pt-3 text-cuerpo-sm font-semibold text-tinta">
        Total barrio:{' '}
        <span className="tabular-nums">{formatearKilosFilas(barrio.totalKilos)}</span>
      </p>
    </section>
  );
}
