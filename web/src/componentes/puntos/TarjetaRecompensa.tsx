import { useId } from 'react';
import type { RecompensaPublica } from '../../api/tipos';
import { formatearPuntos } from '../../utilidades/formato';
import { Boton } from '../ui/Boton';
import { Icono } from '../ui/iconos';

/**
 * Tarjeta de recompensa del catálogo (web/DISENO.md §7.6).
 * Muestra costo, indicador textual "Te alcanza" / "Faltan X puntos" y
 * botón "Canjear" deshabilitado cuando el saldo no alcanza.
 */

export interface PropsTarjetaRecompensa {
  recompensa: RecompensaPublica;
  saldoActual: number;
  alCanjear: (recompensa: RecompensaPublica) => void;
  canjeando?: boolean;
}

export function TarjetaRecompensa({
  recompensa,
  saldoActual,
  alCanjear,
  canjeando = false,
}: PropsTarjetaRecompensa) {
  const idIndicador = useId();
  const alcanza = saldoActual >= recompensa.costoPuntos;
  const faltan = Math.max(0, recompensa.costoPuntos - saldoActual);

  return (
    <article className="flex h-full flex-col rounded-sm border border-borde bg-superficie p-5">
      <h3 className="text-h3 text-tinta">{recompensa.nombre}</h3>
      {recompensa.descripcion ? (
        <p className="mt-2 text-cuerpo-sm text-tinta-suave">
          {recompensa.descripcion}
        </p>
      ) : null}

      <div className="mt-4 flex items-center gap-2 text-cuerpo font-semibold text-tinta">
        <Icono nombre="puntos" tamano={20} className="text-tinta-suave" />
        <span className="tabular-nums">{formatearPuntos(recompensa.costoPuntos)}</span>
        <span className="font-normal text-tinta-suave">puntos</span>
      </div>

      <p
        id={idIndicador}
        className={`mt-3 text-cuerpo-sm font-semibold ${
          alcanza ? 'text-exito' : 'text-alerta'
        }`}
      >
        {alcanza
          ? 'Te alcanza'
          : `Faltan ${formatearPuntos(faltan)} puntos`}
      </p>

      <div className="mt-auto pt-5">
        <Boton
          variante="primario"
          tamano="md"
          className="w-full"
          disabled={!alcanza || canjeando}
          aria-describedby={idIndicador}
          onClick={() => alCanjear(recompensa)}
        >
          Canjear
        </Boton>
      </div>
    </article>
  );
}
