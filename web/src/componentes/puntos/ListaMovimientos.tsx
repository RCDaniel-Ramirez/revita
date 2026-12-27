import type { MovimientoPuntosPublico } from '../../api/tipos';
import {
  formatearFecha,
  formatearKilosFilas,
  formatearPuntosConSigno,
} from '../../utilidades/formato';
import { Icono } from '../ui/iconos';

/**
 * Lista de movimientos de puntos (web/DISENO.md §7.5).
 * Cada fila muestra icono, concepto contextual, fecha y puntos firmados.
 * El signo y el texto (no solo el color) indican si se ganó o se canjeó.
 */

export interface PropsListaMovimientos {
  movimientos: MovimientoPuntosPublico[];
}

function conceptoDeMovimiento(movimiento: MovimientoPuntosPublico): string {
  if (movimiento.tipo === 'CANJEADO') {
    return movimiento.recompensaNombre ?? 'Recompensa canjeada';
  }
  const material = movimiento.materialNombre ?? 'Material reciclado';
  if (movimiento.pesoKg !== null && Number.isFinite(movimiento.pesoKg)) {
    return `${material} — ${formatearKilosFilas(movimiento.pesoKg)}`;
  }
  return material;
}

export function ListaMovimientos({ movimientos }: PropsListaMovimientos) {
  return (
    <ul className="divide-y divide-borde rounded-sm border border-borde bg-superficie">
      {movimientos.map((movimiento) => {
        const esGanado = movimiento.tipo === 'GANADO';
        const puntosFirmados = formatearPuntosConSigno(
          esGanado ? Math.abs(movimiento.puntos) : -Math.abs(movimiento.puntos),
        );

        return (
          <li
            key={movimiento.id}
            className="flex items-start gap-3 px-4 py-4 sm:items-center"
          >
            <span
              className={`mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-sm border sm:mt-0 ${
                esGanado
                  ? 'border-borde bg-superficie-receso text-exito'
                  : 'border-borde bg-superficie-receso text-tinta-suave'
              }`}
              aria-hidden="true"
            >
              <Icono nombre={esGanado ? 'puntos' : 'regalo'} tamano={20} />
            </span>

            <div className="min-w-0 flex-1">
              <p className="text-cuerpo font-semibold text-tinta">
                {conceptoDeMovimiento(movimiento)}
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-cuerpo-sm text-tinta-suave">
                <Icono nombre="calendario" tamano={16} />
                <span className="tabular-nums">
                  {formatearFecha(movimiento.fecha)}
                </span>
                <span className="sr-only">
                  {esGanado ? 'Movimiento ganado' : 'Movimiento canjeado'}
                </span>
              </p>
            </div>

            <p
              className={`shrink-0 text-cuerpo font-semibold tabular-nums ${
                esGanado ? 'text-exito' : 'text-tinta'
              }`}
              aria-label={`${esGanado ? 'Ganaste' : 'Canjeaste'} ${Math.abs(movimiento.puntos)} puntos`}
            >
              <span aria-hidden="true">{puntosFirmados}</span>
            </p>
          </li>
        );
      })}
    </ul>
  );
}
