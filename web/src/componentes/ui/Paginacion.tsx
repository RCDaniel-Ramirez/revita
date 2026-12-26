import { Boton } from './Boton';

/** Paginación del servidor con controles de 44 px y anuncio con `aria-live` (§5.9). */

export interface PropsPaginacion {
  pagina: number;
  totalPaginas: number;
  alCambiar: (pagina: number) => void;
  ariaLabel?: string;
  className?: string;
}

function paginasVisibles(pagina: number, total: number): Array<number | 'elipsis'> {
  const conjunto = new Set<number>([1, total, pagina - 1, pagina, pagina + 1]);
  const ordenadas = [...conjunto]
    .filter((numero) => numero >= 1 && numero <= total)
    .sort((a, b) => a - b);

  const resultado: Array<number | 'elipsis'> = [];
  let anterior = 0;
  for (const numero of ordenadas) {
    if (anterior !== 0 && numero - anterior > 1) resultado.push('elipsis');
    resultado.push(numero);
    anterior = numero;
  }
  return resultado;
}

export function Paginacion({
  pagina,
  totalPaginas,
  alCambiar,
  ariaLabel = 'Paginación',
  className,
}: PropsPaginacion) {
  if (totalPaginas <= 0) return null;

  const total = Math.max(1, totalPaginas);
  const paginaActual = Math.min(Math.max(1, pagina), total);
  const botonesNumericos = total > 5 ? paginasVisibles(paginaActual, total) : [];

  return (
    <nav
      aria-label={ariaLabel}
      className={`flex flex-wrap items-center justify-between gap-3${className ? ` ${className}` : ''}`}
    >
      <Boton
        variante="secundario"
        tamano="md"
        icono="chevron-izq"
        disabled={paginaActual <= 1}
        onClick={() => alCambiar(paginaActual - 1)}
      >
        Anterior
      </Boton>

      <div className="flex flex-wrap items-center justify-center gap-2">
        <p className="text-cuerpo-sm tabular-nums text-tinta-suave" aria-live="polite">
          Página {paginaActual} de {total}
        </p>
        {botonesNumericos.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5">
            {botonesNumericos.map((item, indice) =>
              item === 'elipsis' ? (
                <span
                  key={`elipsis-${indice}`}
                  className="inline-flex h-11 w-8 items-center justify-center text-cuerpo-sm text-tinta-tenue"
                  aria-hidden="true"
                >
                  …
                </span>
              ) : (
                <button
                  key={item}
                  type="button"
                  onClick={() => alCambiar(item)}
                  aria-current={item === paginaActual ? 'page' : undefined}
                  aria-label={`Página ${item}`}
                  className={`inline-flex h-11 w-11 items-center justify-center rounded-sm border text-boton tabular-nums transition-colors duration-corta focus-visible:outline-anillo ${
                    item === paginaActual
                      ? 'border-tinta bg-acento text-tinta'
                      : 'border-borde-control bg-superficie text-tinta hover:bg-superficie-receso'
                  }`}
                >
                  {item}
                </button>
              ),
            )}
          </div>
        ) : null}
      </div>

      <Boton
        variante="secundario"
        tamano="md"
        iconoDerecha="chevron-der"
        disabled={paginaActual >= total}
        onClick={() => alCambiar(paginaActual + 1)}
      >
        Siguiente
      </Boton>
    </nav>
  );
}
