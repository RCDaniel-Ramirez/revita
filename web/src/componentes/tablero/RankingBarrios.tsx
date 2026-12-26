import { useId } from 'react';
import type { BarrioTablero } from '../../api/tipos';
import {
  formatearKilosFilas,
  formatearKilosNumerico,
  formatearRecolecciones,
} from '../../utilidades/formato';

/**
 * Ranking de barrios con barras horizontales propias (sin librerías de gráficas).
 * Respeta el orden recibido de la API (kilos descendentes, empate por id) y
 * calcula el ancho solo para la representación visual.
 */
export interface PropsRankingBarrios {
  barrios: BarrioTablero[];
  seleccionadoId: number | null;
  alSeleccionar: (barrioId: number) => void;
}

export function RankingBarrios({
  barrios,
  seleccionadoId,
  alSeleccionar,
}: PropsRankingBarrios) {
  const idTitulo = useId();
  const maxKilos = barrios.reduce(
    (maximo, barrio) => Math.max(maximo, barrio.totalKilos),
    0,
  );

  return (
    <section aria-labelledby={idTitulo}>
      <h2
        id={idTitulo}
        className="font-cuerpo text-etiqueta uppercase text-tinta-tenue"
      >
        Ranking por barrio
      </h2>
      <ol className="mt-4 divide-y divide-borde border-y border-borde">
        {barrios.map((barrio, indice) => {
          const seleccionado = barrio.barrioId === seleccionadoId;
          const ancho =
            maxKilos > 0
              ? Math.min(
                  100,
                  Math.max(0, (barrio.totalKilos / maxKilos) * 100),
                )
              : 0;

          return (
            <li key={barrio.barrioId}>
              <button
                type="button"
                onClick={() => alSeleccionar(barrio.barrioId)}
                aria-pressed={seleccionado}
                aria-label={`${barrio.barrio}: ${formatearKilosNumerico(
                  barrio.totalKilos,
                )} kilos, ${formatearRecolecciones(
                  barrio.totalRecolecciones,
                )}`}
                className={`flex min-h-12 w-full items-center gap-3 px-3 py-3 text-left transition-colors duration-corta focus-visible:outline-anillo ${
                  seleccionado
                    ? 'bg-superficie-receso ring-2 ring-inset ring-tinta'
                    : 'hover:bg-superficie-receso'
                }`}
              >
                <span className="w-6 shrink-0 text-cuerpo-sm tabular-nums text-tinta-tenue">
                  {indice + 1}.
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                    <span className="min-w-0 truncate text-cuerpo-sm font-semibold text-tinta">
                      {barrio.barrio}
                    </span>
                    <span className="shrink-0 text-cuerpo-sm font-semibold tabular-nums text-tinta">
                      {formatearKilosFilas(barrio.totalKilos)}
                    </span>
                  </span>
                  <span
                    aria-hidden="true"
                    className="mt-1.5 block h-3 w-full overflow-hidden rounded-xs border border-borde-control bg-superficie-receso"
                  >
                    <span
                      className={`block h-full rounded-xs ${
                        seleccionado ? 'bg-acento-fuerte' : 'bg-acento'
                      }`}
                      style={{ width: `${ancho}%` }}
                    />
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
