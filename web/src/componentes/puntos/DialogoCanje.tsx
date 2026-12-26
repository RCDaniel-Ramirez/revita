import type { ReactNode } from 'react';
import type { RecompensaPublica } from '../../api/tipos';
import { formatearPuntos } from '../../utilidades/formato';
import { Confirmacion } from '../ui/Confirmacion';

/**
 * Diálogo de confirmación de canje (web/DISENO.md §7.6).
 * Reutiliza `Confirmacion` y muestra recompensa, puntos a descontar y
 * saldo restante estimado antes de confirmar.
 */

export interface PropsDialogoCanje {
  abierto: boolean;
  recompensa: RecompensaPublica | null;
  saldoActual: number;
  cargando?: boolean;
  /** Error de la operación (p. ej. 409/400/429). Se muestra dentro del diálogo. */
  error?: ReactNode;
  alConfirmar: () => void;
  alCerrar: () => void;
}

export function DialogoCanje({
  abierto,
  recompensa,
  saldoActual,
  cargando = false,
  error,
  alConfirmar,
  alCerrar,
}: PropsDialogoCanje) {
  const nombre = recompensa?.nombre ?? 'esta recompensa';
  const costo = recompensa?.costoPuntos ?? 0;
  const saldoRestante = Math.max(0, saldoActual - costo);

  return (
    <Confirmacion
      abierto={abierto}
      titulo={`¿Canjear por ${nombre}?`}
      mensaje={
        <div className="space-y-2">
          <p>
            Se descontarán{' '}
            <span className="font-semibold tabular-nums text-tinta">
              {formatearPuntos(costo)} puntos
            </span>{' '}
            de tu saldo.
          </p>
          <p className="text-cuerpo-sm">
            Saldo actual:{' '}
            <span className="tabular-nums">{formatearPuntos(saldoActual)}</span>{' '}
            puntos. Saldo restante estimado:{' '}
            <span className="font-semibold tabular-nums text-tinta">
              {formatearPuntos(saldoRestante)}
            </span>{' '}
            puntos.
          </p>
        </div>
      }
      textoConfirmar="Confirmar canje"
      textoCancelar="Volver"
      textoCargando="Canjeando…"
      variante="primario"
      cargando={cargando}
      alConfirmar={alConfirmar}
      alCerrar={alCerrar}
    >
      {error}
    </Confirmacion>
  );
}
