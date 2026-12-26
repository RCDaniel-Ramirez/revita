import { useEffect, useState } from 'react';
import type { KeyboardEvent } from 'react';
import {
  botellaPlastica,
  botellaVidrio,
  cartonPapel,
  electronicos,
  latasAluminio,
} from '../../api/recursos';
import { MarcoPagina } from '../layout/MarcoPagina';
import { Boton } from '../ui/Boton';
import { Icono } from '../ui/iconos';

/**
 * Carrusel educativo de materiales (web/DISENO.md §6.3).
 * - Lámina editorial 7/12 + 5/12 alternando lado, sin rejilla de tarjetas.
 * - Autoplay continuo: primer cambio (1.5 s) y luego cada 3 s.
 * - Pausa solo por botón manual, pestaña oculta o `prefers-reduced-motion`.
 */

interface LaminaMaterial {
  id: string;
  nombre: string;
  descripcion: string;
  imagen: string;
  alt: string;
}

const LAMINAS: LaminaMaterial[] = [
  {
    id: 'plastico',
    nombre: 'Plástico',
    descripcion:
      'Enjuaga, aplasta y deposita las botellas de bebidas en la bolsa blanca.',
    imagen: botellaPlastica,
    alt: 'Botella de plástico lista para reciclar',
  },
  {
    id: 'vidrio',
    nombre: 'Vidrio',
    descripcion:
      'Frascos y botellas sin líquidos. Las tapas metálicas se separan.',
    imagen: botellaVidrio,
    alt: 'Frasco de vidrio para reciclaje',
  },
  {
    id: 'carton',
    nombre: 'Cartón y papel',
    descripcion:
      'Seco y sin grasas. Aplana las cajas para que ocupen menos.',
    imagen: cartonPapel,
    alt: 'Cartón y papel apilados para reciclar',
  },
  {
    id: 'aluminio',
    nombre: 'Aluminio',
    descripcion: 'Latas y tapas, enjuagadas antes de depositar.',
    imagen: latasAluminio,
    alt: 'Latas de aluminio para reciclar',
  },
  {
    id: 'electronicos',
    nombre: 'Electrónicos',
    descripcion:
      'Pilas, cables y aparatos: lleva los a un punto de recolección especial.',
    imagen: electronicos,
    alt: 'Residuos electrónicos para disposición especial',
  },
];

const TOTAL = LAMINAS.length;
const INTERVALO_MS = 3000;
const PRIMER_CAMBIO_MS = 1500;

const CLASE_CONTROL =
  'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-sm border border-borde-control bg-superficie text-tinta transition-colors duration-corta hover:bg-superficie-receso focus-visible:outline-anillo';

function useMovimientoReducido(): boolean {
  const [reducido, setReducido] = useState<boolean>(() => {
    if (
      typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function'
    ) {
      return false;
    }
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function'
    ) {
      return undefined;
    }
    const consulta = window.matchMedia('(prefers-reduced-motion: reduce)');
    const alCambiar = (): void => setReducido(consulta.matches);
    consulta.addEventListener?.('change', alCambiar);
    return () => consulta.removeEventListener?.('change', alCambiar);
  }, []);

  return reducido;
}

export function CarruselMateriales() {
  const [indice, setIndice] = useState(0);
  const [pausado, setPausado] = useState(false);
  const [pestanaOculta, setPestanaOculta] = useState<boolean>(() =>
    typeof document === 'undefined' ? false : document.hidden,
  );
  const movimientoReducido = useMovimientoReducido();

  useEffect(() => {
    const actualizar = (): void => setPestanaOculta(document.hidden);
    document.addEventListener('visibilitychange', actualizar);
    return () => document.removeEventListener('visibilitychange', actualizar);
  }, []);

  useEffect(() => {
    if (movimientoReducido || pausado || pestanaOculta) return undefined;

    let intervaloId: number | undefined;
    const timeoutId = window.setTimeout(() => {
      setIndice((actual) => (actual + 1) % TOTAL);
      intervaloId = window.setInterval(() => {
        setIndice((actual) => (actual + 1) % TOTAL);
      }, INTERVALO_MS);
    }, PRIMER_CAMBIO_MS);

    return () => {
      window.clearTimeout(timeoutId);
      if (intervaloId !== undefined) window.clearInterval(intervaloId);
    };
  }, [pausado, movimientoReducido, pestanaOculta]);

  const irA = (nuevoIndice: number): void => {
    setIndice(((nuevoIndice % TOTAL) + TOTAL) % TOTAL);
  };

  const manejarTeclado = (evento: KeyboardEvent<HTMLDivElement>): void => {
    if (evento.key === 'ArrowLeft') {
      evento.preventDefault();
      irA(indice - 1);
    } else if (evento.key === 'ArrowRight') {
      evento.preventDefault();
      irA(indice + 1);
    }
  };

  const laminaActual = LAMINAS[indice];
  const anuncioActivo = movimientoReducido || pausado ? 'polite' : 'off';

  return (
    <section className="bg-superficie py-16 md:py-24">
      <MarcoPagina>
        <div
          role="region"
          aria-roledescription="carrusel"
          aria-label="Materiales reciclables"
          tabIndex={0}
          onKeyDown={manejarTeclado}
          className="rounded-sm focus-visible:outline-anillo"
        >
          <div className="overflow-hidden">
            <div
              className="flex transition-transform duration-500 ease-in-out motion-reduce:transition-none"
              style={{
                width: `${TOTAL * 100}%`,
                transform: `translateX(-${indice * (100 / TOTAL)}%)`,
              }}
            >
              {LAMINAS.map((lamina, posicion) => {
                const activa = posicion === indice;
                const imagenIzquierda = posicion % 2 === 0;
                return (
                  <div
                    key={lamina.id}
                    role="group"
                    aria-roledescription="lámina"
                    aria-label={`${posicion + 1} de ${TOTAL}: ${lamina.nombre}`}
                    aria-hidden={activa ? undefined : true}
                    className={`shrink-0 transition-opacity duration-500 ease-in-out motion-reduce:transition-none ${
                      activa ? 'opacity-100' : 'opacity-0'
                    }`}
                    style={{ width: `${100 / TOTAL}%` }}
                  >
                    <div className="grid items-center gap-8 lg:grid-cols-12">
                      <div
                        className={`order-1 ${
                          imagenIzquierda
                            ? 'lg:order-1 lg:col-span-7'
                            : 'lg:order-2 lg:col-span-7'
                        }`}
                      >
                        <img
                          src={lamina.imagen}
                          alt={lamina.alt}
                          loading={posicion === 0 ? 'eager' : 'lazy'}
                          decoding="async"
                          className="h-60 w-full rounded object-cover sm:h-72 lg:h-80"
                        />
                      </div>
                      <div
                        className={`order-2 ${
                          imagenIzquierda
                            ? 'lg:order-2 lg:col-span-5'
                            : 'lg:order-1 lg:col-span-5'
                        }`}
                      >
                        <p className="text-etiqueta uppercase text-tinta-tenue">
                          Materiales
                        </p>
                        <h2 className="mt-2 text-h2 text-tinta">
                          {lamina.nombre}
                        </h2>
                        <p className="mt-3 max-w-prose text-cuerpo text-tinta-suave">
                          {lamina.descripcion}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-label="Lámina anterior"
                onClick={() => irA(indice - 1)}
                className={CLASE_CONTROL}
              >
                <Icono nombre="flecha-izq" tamano={20} />
              </button>
              <button
                type="button"
                aria-label="Lámina siguiente"
                onClick={() => irA(indice + 1)}
                className={CLASE_CONTROL}
              >
                <Icono nombre="flecha-der" tamano={20} />
              </button>
              <Boton
                variante="secundario"
                tamano="md"
                onClick={() => setPausado((valor) => !valor)}
                disabled={movimientoReducido}
                aria-label={
                  movimientoReducido
                    ? 'Reproducción automática desactivada'
                    : pausado
                      ? 'Reanudar carrusel'
                      : 'Pausar carrusel'
                }
              >
                {pausado ? 'Reanudar' : 'Pausar'}
              </Boton>
            </div>

            <div
              role="group"
              aria-label="Seleccionar lámina"
              className="flex items-center"
            >
              {LAMINAS.map((lamina, posicion) => (
                <button
                  key={lamina.id}
                  type="button"
                  aria-label={`Ir a la lámina ${posicion + 1} de ${TOTAL}`}
                  aria-current={posicion === indice ? 'true' : undefined}
                  onClick={() => irA(posicion)}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-sm focus-visible:outline-anillo"
                >
                  <span
                    aria-hidden="true"
                    className={`block h-3 w-3 rounded-xs border ${
                      posicion === indice
                        ? 'border-tinta bg-acento'
                        : 'border-borde-control bg-superficie'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          {movimientoReducido ? (
            <p className="mt-2 text-cuerpo-sm text-tinta-tenue">
              La reproducción automática está desactivada por tu preferencia de
              movimiento reducido.
            </p>
          ) : null}

          <p
            className="sr-only"
            aria-live={anuncioActivo}
          >{`Lámina ${indice + 1} de ${TOTAL}: ${
            laminaActual?.nombre ?? ''
          }`}</p>
        </div>
      </MarcoPagina>
    </section>
  );
}
