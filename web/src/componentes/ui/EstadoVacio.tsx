import type { ReactNode } from 'react';
import { Icono, type NombreIcono } from './iconos';

/** Estado vacío con título concreto, explicación y acción opcional (§5.7). */

export interface PropsEstadoVacio {
  titulo: string;
  descripcion?: string;
  icono?: NombreIcono;
  /** Ilustración real opcional (p. ej. `tomar_foto_reciduos.avif`). */
  ilustracion?: ReactNode;
  accion?: ReactNode;
  className?: string;
}

export function EstadoVacio({
  titulo,
  descripcion,
  icono = 'bolsa',
  ilustracion,
  accion,
  className,
}: PropsEstadoVacio) {
  return (
    <div
      className={`mx-auto flex w-full max-w-md flex-col items-center gap-3 rounded-sm border border-borde bg-superficie px-6 py-10 text-center${className ? ` ${className}` : ''}`}
    >
      {ilustracion ? (
        <div className="w-full max-w-[320px]">{ilustracion}</div>
      ) : (
        <span
          className="inline-flex h-16 w-16 items-center justify-center rounded-sm bg-superficie-receso text-tinta"
          aria-hidden="true"
        >
          <Icono nombre={icono} tamano={32} />
        </span>
      )}
      <p className="text-h3 text-tinta">{titulo}</p>
      {descripcion ? (
        <p className="max-w-prose text-cuerpo-sm text-tinta-suave">{descripcion}</p>
      ) : null}
      {accion ? <div className="mt-2">{accion}</div> : null}
    </div>
  );
}
