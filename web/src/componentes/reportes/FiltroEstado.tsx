import type { EstadoReporte } from '../../api/tipos';
import { Selector } from '../ui/Selector';

/**
 * Filtro de estado de reportes (web/DISENO.md §7.3).
 * "Todos" se representa con `undefined` (`value=""` en el selector nativo).
 */

export interface PropsFiltroEstado {
  valor: EstadoReporte | undefined;
  alCambiar: (estado: EstadoReporte | undefined) => void;
  className?: string;
}

const OPCIONES: Array<{ valor: EstadoReporte; etiqueta: string }> = [
  { valor: 'PENDIENTE', etiqueta: 'PENDIENTE' },
  { valor: 'RECOGIDO', etiqueta: 'RECOGIDO' },
  { valor: 'CANCELADO', etiqueta: 'CANCELADO' },
];

export function FiltroEstado({
  valor,
  alCambiar,
  className,
}: PropsFiltroEstado) {
  return (
    <Selector
      etiqueta="Filtrar por estado"
      etiquetaOculta
      icono="filtro"
      textoInicial="Todos"
      opciones={OPCIONES}
      value={valor ?? ''}
      onChange={(evento) => {
        const seleccionado = evento.target.value;
        alCambiar(
          seleccionado === '' ? undefined : (seleccionado as EstadoReporte),
        );
      }}
      className={className}
    />
  );
}
