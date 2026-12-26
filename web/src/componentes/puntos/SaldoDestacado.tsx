import { formatearPuntos } from '../../utilidades/formato';

/**
 * Panel de saldo de puntos (web/DISENO.md §7.5–§7.6).
 * Muestra la cifra con jerarquía tipográfica y la etiqueta "SALDO".
 */
export interface PropsSaldoDestacado {
  saldo: number;
  /** Etiqueta visible bajo/encima del número. */
  etiqueta?: string;
  className?: string;
}

export function SaldoDestacado({
  saldo,
  etiqueta = 'Saldo',
  className,
}: PropsSaldoDestacado) {
  return (
    <div
      className={`rounded-sm border border-borde bg-superficie px-5 py-5${className ? ` ${className}` : ''}`}
    >
      <p className="text-etiqueta uppercase text-tinta-tenue">{etiqueta}</p>
      <p className="mt-2 font-titular text-cifra font-black tabular-nums leading-none text-tinta">
        {formatearPuntos(saldo)}
      </p>
      <p className="mt-2 text-cuerpo-sm text-tinta-suave">puntos disponibles</p>
    </div>
  );
}
