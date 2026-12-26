import type { ReactNode } from 'react';
import { Boton } from './Boton';
import { Icono, type NombreIcono } from './iconos';

/** Aviso de estado (web/DISENO.md §5.4). */

export type VarianteAviso = 'info' | 'exito' | 'alerta' | 'error';

const ESTILOS: Record<VarianteAviso, { contenedor: string; icono: NombreIcono }> = {
  info: { contenedor: 'border-info bg-info-suave text-info', icono: 'info' },
  exito: { contenedor: 'border-exito bg-exito-suave text-exito', icono: 'exito' },
  alerta: { contenedor: 'border-alerta bg-alerta-suave text-alerta', icono: 'alerta' },
  error: { contenedor: 'border-error bg-error-suave text-error', icono: 'error' },
};

export interface PropsAviso {
  variante: VarianteAviso;
  titulo?: string;
  children?: ReactNode;
  /** Acción opcional (enlace o botón). Si se usa `alReintentar`, no hace falta. */
  accion?: ReactNode;
  /** Atajo para la variante `error` con botón secundario "Reintentar". */
  alReintentar?: () => void;
  className?: string;
}

export function Aviso({
  variante,
  titulo,
  children,
  accion,
  alReintentar,
  className,
}: PropsAviso) {
  const { contenedor, icono } = ESTILOS[variante];
  // DISENO.md §5.4: info/éxito (y alerta) se anuncian como estado; error como alerta.
  const rol = variante === 'error' ? 'alert' : 'status';
  const accionFinal =
    accion ??
    (variante === 'error' && alReintentar ? (
      <Boton
        variante="secundario"
        tamano="sm"
        icono="reintentar"
        onClick={alReintentar}
      >
        Reintentar
      </Boton>
    ) : null);

  return (
    <div
      role={rol}
      className={`flex items-start gap-3 rounded-sm border p-4${className ? ` ${className}` : ''} ${contenedor}`}
    >
      <Icono nombre={icono} tamano={20} className="mt-0.5" />
      <div className="min-w-0 flex-1 space-y-1">
        {titulo ? <h3 className="font-cuerpo text-h3">{titulo}</h3> : null}
        {children ? <div className="text-cuerpo-sm">{children}</div> : null}
        {accionFinal ? <div className="pt-2">{accionFinal}</div> : null}
      </div>
    </div>
  );
}
