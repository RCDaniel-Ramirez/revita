import { Boton } from './Boton';
import { Icono } from './iconos';

/** Estado de error con mensaje exacto del backend y botón "Reintentar" (§5.8). */

export interface PropsEstadoError {
  mensaje: string;
  titulo?: string;
  alReintentar?: () => void;
  className?: string;
}

export function EstadoError({
  mensaje,
  titulo = 'No se pudieron cargar los datos',
  alReintentar,
  className,
}: PropsEstadoError) {
  return (
    <div
      role="alert"
      className={`mx-auto flex w-full max-w-md flex-col items-center gap-3 rounded-sm border border-error bg-superficie px-6 py-10 text-center${className ? ` ${className}` : ''}`}
    >
      <span
        className="inline-flex h-16 w-16 items-center justify-center rounded-sm bg-error-suave text-error"
        aria-hidden="true"
      >
        <Icono nombre="error" tamano={32} />
      </span>
      <p className="text-h3 text-tinta">{titulo}</p>
      <p className="max-w-prose text-cuerpo-sm text-error">{mensaje}</p>
      {alReintentar ? (
        <div className="mt-2">
          <Boton variante="secundario" tamano="md" icono="reintentar" onClick={alReintentar}>
            Reintentar
          </Boton>
        </div>
      ) : null}
    </div>
  );
}
