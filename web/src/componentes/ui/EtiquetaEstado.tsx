import type { EstadoReporte } from '../../api/tipos';
import { Icono, type NombreIcono } from './iconos';

/**
 * Etiqueta de estado de reporte (web/DISENO.md §5.5).
 * El texto es obligatorio: el estado nunca depende solo del color.
 */

interface EstiloEstado {
  texto: string;
  clases: string;
  icono: NombreIcono;
}

const ESTADOS: Record<EstadoReporte, EstiloEstado> = {
  PENDIENTE: {
    texto: 'PENDIENTE',
    clases: 'border-alerta bg-alerta-suave text-alerta',
    icono: 'alerta',
  },
  RECOGIDO: {
    texto: 'RECOGIDO',
    clases: 'border-exito bg-exito-suave text-exito',
    icono: 'exito',
  },
  CANCELADO: {
    texto: 'CANCELADO',
    clases: 'border-borde-control bg-superficie-receso text-tinta-tenue',
    icono: 'cerrar',
  },
};

export interface PropsEtiquetaEstado {
  estado: EstadoReporte;
  className?: string;
}

export function EtiquetaEstado({ estado, className }: PropsEtiquetaEstado) {
  const { texto, clases, icono } = ESTADOS[estado];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 text-etiqueta uppercase${className ? ` ${className}` : ''} ${clases}`}
    >
      <Icono nombre={icono} tamano={14} />
      {texto}
    </span>
  );
}
