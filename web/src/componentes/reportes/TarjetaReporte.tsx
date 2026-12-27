import type { ReportePublico } from '../../api/tipos';
import { formatearFecha } from '../../utilidades/formato';
import { Boton } from '../ui/Boton';
import { EtiquetaEstado } from '../ui/EtiquetaEstado';
import { Icono } from '../ui/iconos';
import { FotoReporte } from './FotoReporte';

/**
 * Tarjeta de un reporte ciudadano (web/DISENO.md §7.3).
 * - Resuelve material y barrio desde el catálogo; si el ítem fue desactivado
 *   (no llega en la lista activa), usa los respaldos `Material #ID` / `Barrio #ID`.
 * - La acción "Cancelar reporte" aparece únicamente mientras el estado es
 *   `PENDIENTE` (RF10).
 */

export interface PropsTarjetaReporte {
  reporte: ReportePublico;
  materialNombre?: string;
  barrioNombre?: string;
  alCancelar?: (reporte: ReportePublico) => void;
  cancelando?: boolean;
}

export function TarjetaReporte({
  reporte,
  materialNombre,
  barrioNombre,
  alCancelar,
  cancelando = false,
}: PropsTarjetaReporte) {
  const nombreMaterial =
    materialNombre ?? `Material #${reporte.materialId}`;
  const nombreBarrio = barrioNombre ?? `Barrio #${reporte.barrioId}`;
  const descripcion =
    reporte.descripcion !== null && reporte.descripcion.trim() !== ''
      ? reporte.descripcion.trim()
      : 'Sin descripción.';

  return (
    <article className="rounded-sm border border-borde bg-superficie p-4">
      <div className="grid grid-cols-[96px_1fr] gap-4">
        <FotoReporte
          fotoUrl={reporte.fotoUrl}
          alt={`Foto del reporte de ${nombreMaterial}`}
          className="h-24 w-24 shrink-0"
        />

        <div className="min-w-0">
          <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
            <div className="min-w-0">
              <h3 className="break-words text-h3 text-tinta">{nombreMaterial}</h3>
              <p className="mt-1 flex items-center gap-1.5 text-cuerpo-sm text-tinta-suave">
                <Icono nombre="ubicacion" tamano={16} />
                <span className="break-words">{nombreBarrio}</span>
              </p>
            </div>
            <EtiquetaEstado estado={reporte.estado} />
          </div>

          <p className="mt-2 flex items-center gap-1.5 text-cuerpo-sm text-tinta-suave">
            <Icono nombre="calendario" tamano={16} />
            <span className="tabular-nums">
              {formatearFecha(reporte.fechaCreacion)}
            </span>
          </p>

          <p className="mt-2 break-words text-cuerpo-sm text-tinta-suave">
            {descripcion}
          </p>
        </div>
      </div>

      {reporte.estado === 'PENDIENTE' && alCancelar ? (
        <div className="mt-4 flex justify-end">
          <Boton
            variante="peligro"
            tamano="md"
            icono="bolsa"
            cargando={cancelando}
            textoCargando="Cancelando…"
            onClick={() => alCancelar(reporte)}
            className="w-full sm:w-auto"
          >
            Cancelar reporte
          </Boton>
        </div>
      ) : null}
    </article>
  );
}
