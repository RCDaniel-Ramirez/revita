import { formatearKilos, formatearNumero } from '../../utilidades/formato';

/**
 * Cifras principales del tablero público (web/DISENO.md §6.2).
 * La tercera cifra se deriva de `porBarrio.length`; las otras dos son los
 * totales exactos que entrega la API, sin recálculos.
 */
export interface PropsTarjetaTotales {
  totalKilos: number;
  totalRecolecciones: number;
  barriosConRecoleccion: number;
}

export function TarjetaTotales({
  totalKilos,
  totalRecolecciones,
  barriosConRecoleccion,
}: PropsTarjetaTotales) {
  return (
    <section aria-label="Totales del tablero">
      <dl className="grid gap-6 border-y border-borde py-6 sm:grid-cols-3 sm:gap-0 sm:divide-x sm:divide-borde">
        <div className="flex flex-col sm:px-6 sm:first:pl-0 sm:last:pr-0">
          <dt className="order-2 mt-1 text-cuerpo-sm text-tinta-suave">
            kilos reciclados
          </dt>
          <dd className="order-1 font-titular text-cifra tabular-nums text-tinta">
            {formatearKilos(totalKilos)}
          </dd>
        </div>
        <div className="flex flex-col sm:px-6 sm:first:pl-0 sm:last:pr-0">
          <dt className="order-2 mt-1 text-cuerpo-sm text-tinta-suave">
            recolecciones
          </dt>
          <dd className="order-1 font-titular text-cifra tabular-nums text-tinta">
            {formatearNumero(totalRecolecciones, { maximumFractionDigits: 0 })}
          </dd>
        </div>
        <div className="flex flex-col sm:px-6 sm:first:pl-0 sm:last:pr-0">
          <dt className="order-2 mt-1 text-cuerpo-sm text-tinta-suave">
            barrios con recolección
          </dt>
          <dd className="order-1 font-titular text-cifra tabular-nums text-tinta">
            {formatearNumero(barriosConRecoleccion, {
              maximumFractionDigits: 0,
            })}
          </dd>
        </div>
      </dl>
    </section>
  );
}
