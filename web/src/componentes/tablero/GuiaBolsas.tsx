import { puntoRecoleccion } from '../../api/recursos';
import { MarcoPagina } from '../layout/MarcoPagina';
import { Icono } from '../ui/iconos';

/**
 * Guía educativa "Bolsa blanca vs Bolsa negra" (web/DISENO.md §6.4).
 * Dos bloques contrastados (superficie vs tinta), sin gradientes ni texto
 * sobre imagen.
 */

const RESIDUOS_BLANCA = ['Cartón y papel', 'Plástico', 'Vidrio', 'Aluminio'];
const RESIDUOS_NEGRA = [
  'Residuos orgánicos y húmedos',
  'Servilletas y papel sucio',
  'Pañales',
  'Restos con grasa',
];

function ListaResiduos({
  elementos,
  claseTexto,
}: {
  elementos: string[];
  claseTexto: string;
}) {
  return (
    <ul className="mt-2 space-y-2">
      {elementos.map((elemento) => (
        <li
          key={elemento}
          className={`flex items-start gap-2.5 text-cuerpo ${claseTexto}`}
        >
          <span
            aria-hidden="true"
            className="mt-2 block h-1.5 w-1.5 shrink-0 bg-acento"
          />
          <span>{elemento}</span>
        </li>
      ))}
    </ul>
  );
}

export function GuiaBolsas() {
  return (
    <section id="guia" className="scroll-mt-20 bg-fondo py-16 md:py-24">
      <MarcoPagina>
        <h2 className="text-h2 text-tinta">
          Separa bien: bolsa blanca y bolsa negra
        </h2>
        <img
          src={puntoRecoleccion}
          alt="Punto de recolección con bolsas separadas"
          loading="lazy"
          decoding="async"
          className="mt-6 h-60 w-full rounded object-cover"
        />

        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <div className="rounded-sm border border-borde-control bg-superficie p-6">
            <div className="flex items-center gap-3">
              <Icono nombre="bolsa" tamano={24} className="text-tinta" />
              <h3 className="text-h3 text-tinta">Bolsa blanca</h3>
            </div>
            <p className="mt-4 text-cuerpo-sm font-semibold text-tinta">
              Secos y limpios:
            </p>
            <ListaResiduos elementos={RESIDUOS_BLANCA} claseTexto="text-tinta" />
            <p className="mt-4 text-cuerpo-sm text-tinta-suave">
              Enjuaga y seca antes de depositar.
            </p>
          </div>

          <div className="rounded-sm bg-tinta p-6 text-superficie">
            <div className="flex items-center gap-3">
              <Icono nombre="bolsa" tamano={24} className="text-acento" />
              <h3 className="text-h3 text-superficie">Bolsa negra</h3>
            </div>
            <p className="mt-4 text-cuerpo-sm font-semibold text-superficie">
              No reciclables:
            </p>
            <ListaResiduos
              elementos={RESIDUOS_NEGRA}
              claseTexto="text-superficie"
            />
            <p className="mt-4 text-cuerpo-sm text-superficie">
              Va a la recolección normal.
            </p>
          </div>
        </div>
      </MarcoPagina>
    </section>
  );
}
