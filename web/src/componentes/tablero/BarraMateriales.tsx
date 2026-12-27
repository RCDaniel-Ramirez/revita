import type { MaterialTablero } from '../../api/tipos';
import {
  formatearKilosFilas,
  formatearNumero,
  formatearRecolecciones,
} from '../../utilidades/formato';

/**
 * Lista de materiales con barra proporcional, kilos y recolecciones explícitas.
 * Se reutiliza en el detalle del barrio y en el desglose total por material.
 */
export interface PropsBarraMateriales {
  materiales: MaterialTablero[];
  /** Denominador opcional para mostrar el porcentaje sobre el total. */
  totalKilos?: number;
  mostrarPorcentaje?: boolean;
  /** Si es `false`, se ocultan las recolecciones de cada material. */
  mostrarRecolecciones?: boolean;
  className?: string;
}

export function BarraMateriales({
  materiales,
  totalKilos,
  mostrarPorcentaje = false,
  mostrarRecolecciones = true,
  className,
}: PropsBarraMateriales) {
  if (materiales.length === 0) {
    return (
      <p className="mt-3 text-cuerpo-sm text-tinta-tenue">
        Sin materiales registrados.
      </p>
    );
  }

  const maxKilos = materiales.reduce(
    (maximo, material) => Math.max(maximo, material.totalKilos),
    0,
  );
  const denominador = totalKilos ?? 0;

  return (
    <ul className={`mt-3 space-y-4${className ? ` ${className}` : ''}`}>
      {materiales.map((material) => {
        const ancho =
          maxKilos > 0
            ? Math.min(
                100,
                Math.max(0, (material.totalKilos / maxKilos) * 100),
              )
            : 0;
        const porcentaje =
          denominador > 0 ? (material.totalKilos / denominador) * 100 : 0;

        return (
          <li key={material.materialId}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
              <span className="min-w-0 text-cuerpo-sm font-semibold text-tinta">
                {material.material}
              </span>
              <span className="shrink-0 text-cuerpo-sm font-semibold tabular-nums text-tinta">
                {formatearKilosFilas(material.totalKilos)}
              </span>
            </div>
            <span
              aria-hidden="true"
              className="mt-1.5 block h-2 w-full overflow-hidden rounded-xs border border-borde-control bg-superficie-receso"
            >
              <span
                className="block h-full rounded-xs bg-acento-fuerte"
                style={{ width: `${ancho}%` }}
              />
            </span>
            <p className="mt-1 flex flex-wrap items-center justify-between gap-x-3 text-cuerpo-sm tabular-nums text-tinta-suave">
              {mostrarRecolecciones ? (
                <span>{formatearRecolecciones(material.totalRecolecciones)}</span>
              ) : null}
              {mostrarPorcentaje ? (
                <span>
                  {formatearNumero(porcentaje, {
                    minimumFractionDigits: 1,
                    maximumFractionDigits: 1,
                  })}{' '}
                  %
                </span>
              ) : null}
            </p>
          </li>
        );
      })}
    </ul>
  );
}
