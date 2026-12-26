import {
  carroRecolector,
  familiaReciclando,
  gestoresResiduos,
} from '../../api/recursos';
import { MarcoPagina } from '../layout/MarcoPagina';

/**
 * Tres secciones informativas de la landing con ritmos distintos
 * (web/DISENO.md §6.5):
 * A) texto 5/12 + imagen 7/12 · B) imagen a sangre 6/12 + texto en tinta ·
 * C) imagen arriba + texto a dos columnas tipo nota de periódico.
 */
export function SeccionesInformativas() {
  return (
    <>
      {/* Layout A — "Cómo se recolecta" */}
      <section className="bg-superficie py-16 md:py-24">
        <MarcoPagina>
          <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-5">
              <h2 className="text-h2 text-tinta">Cómo se recolecta</h2>
              <p className="mt-4 max-w-prose text-cuerpo text-tinta-suave">
                Sin filas ni complicaciones. Conectamos tus materiales reciclables
                 directamente con los gestores de tu barrio para que el cambio
                  ocurra en tu propia puerta.
              </p>
              <div className="mt-6 border-l-2 border-acento pl-4">
                <p className="text-etiqueta uppercase text-tinta-tenue">
                  Tú separas en casa, nosotros vamos por ello.
                </p>
                <ol className="mt-3 space-y-3">
                  <li className="flex gap-3 text-cuerpo-sm text-tinta">
                    <span className="font-titular text-h3 leading-none text-tinta">
                      1
                    </span>
                    <span>
                      <strong className="font-semibold">Reporta en segundos.</strong>{' '}
                      Toma una foto de tu material limpio y seco o indícanos qué tipo 
                      de residuo es y comparte tu ubicación desde la app o la web.
                    </span>
                  </li>
                  <li className="flex gap-3 text-cuerpo-sm text-tinta">
                    <span className="font-titular text-h3 leading-none text-tinta">
                      2
                    </span>
                    <span>
                      <strong className="font-semibold">
                        Recolección y pesaje transparente.
                      </strong>{' '}
                      Un gestor autorizado de tu zona recibe tu reporte, pasa a 
                      recoger el material y registra los kilos exactos al momento 
                      de la entrega..
                    </span>
                  </li>
                  <li className="flex gap-3 text-cuerpo-sm text-tinta">
                    <span className="font-titular text-h3 leading-none text-tinta">
                      3
                    </span>
                    <span>
                      <strong className="font-semibold">
                        Suma puntos y gana.
                      </strong>{' '}
                      Apenas se confirma el peso, tus puntos se acreditan 
                      automáticamente en tu cuenta. ¡Cámbialos por recompensas 
                      reales y mira cómo crece el impacto de tu barrio!.
                    </span>
                  </li>
                </ol>
              </div>
            </div>
            <div className="lg:col-span-7">
              <img
                src={carroRecolector}
                alt="Carro de recolección recorriendo el barrio"
                loading="lazy"
                decoding="async"
                className="h-64 w-full rounded object-cover sm:h-80 lg:h-[420px]"
              />
            </div>
          </div>
        </MarcoPagina>
      </section>

      {/* Layout B — "Lo que cambia en el barrio" */}
      <section className="bg-tinta text-superficie">
        <div className="grid items-stretch lg:grid-cols-12">
          <img
            src={familiaReciclando}
            alt="Familia separando residuos para reciclar"
            loading="lazy"
            decoding="async"
            className="h-64 w-full object-cover sm:h-80 lg:h-full lg:min-h-[460px] lg:col-span-6"
          />
          <div className="flex items-center px-4 py-16 sm:px-6 lg:py-24 lg:pl-12 lg:pr-10 xl:pr-16 lg:col-span-6">
            <div className="max-w-prose">
              <p className="text-etiqueta uppercase text-acento">
                Impacto en familia y comunidad
              </p>
              <h2 className="mt-2 text-h2 text-superficie">
                Pequeñas acciones en casa, grandes cambios en tu barrio.
              </h2>
              
              <p className="mt-4 text-cuerpo text-superficie">
                Reciclar no es solo separar una botella; es enseñar con el ejemplo, 
                cuidar el lugar donde crecen los nuestros y construir una comunidad 
                más limpia para todos.
              </p>
              <ol className="mt-3 space-y-3">
                  <li className="flex gap-3 text-cuerpo-sm text-superficie">
                    <span className="font-titular text-h3 leading-none text-superficie">
                      1
                    </span>
                    <span>
                      <strong className="font-semibold text-acento">Educación que se vive en casa.</strong>{' '}
                      Involucra a toda la familia en un hábito sencillo que transforma la 
                      rutina diaria en un acto de cuidado real.
                    </span>
                  </li>
                  <li className="flex gap-3 text-cuerpo-sm text-superficie">
                    <span className="font-titular text-h3 leading-none text-superficie">
                      2
                    </span>
                    <span>
                      <strong className="font-semibold text-acento">
                        Un barrio más limpio y vivo.
                      </strong>{' '}
                      Menos residuos en las calles y rellenos significa parques 
                      más sanos y espacios que dan gusto compartir.
                    </span>
                  </li>
                  <li className="flex gap-3 text-cuerpo-sm text-superficie">
                    <span className="font-titular text-h3 leading-none text-superficie">
                      3
                    </span>
                    <span>
                      <strong className="font-semibold text-acento">
                        Resultados que sí puedes ver.
                      </strong>{' '}
                      Cada kilo reportado suma al ranking público 
                      de tu barrio. ¡Tu esfuerzo se convierte en progreso medible
                       y recompensas para tu hogar!.
                    </span>
                  </li>
                </ol>
            </div>
          </div>
        </div>
      </section>

      {/* Layout C — "La labor de ReVita" */}
      <section className="bg-superficie-receso py-16 md:py-24">
        <MarcoPagina>
          <img
            src={gestoresResiduos}
            alt="Gestores de residuos trabajando en la labor de ReVita"
            loading="lazy"
            decoding="async"
            className="h-64 w-full rounded object-cover sm:h-80 lg:h-[420px]"
          />
          <p className="mt-8 text-etiqueta uppercase text-tinta-tenue">
            Quiénes somos y nuestros gestores
          </p>
          <h2 className="mt-2 text-h2 text-tinta">Tecnología con sentido humano para dignificar el reciclaje</h2>
          <div className="mt-4 grid gap-6 lg:grid-cols-2 lg:gap-10">
            <p className="text-cuerpo text-tinta-suave">
              En ReVita no solo conectamos puntos en un mapa; respaldamos el 
              trabajo de los recicladores de oficio de tu barrio con 
              herramientas digitales que hacen su labor más segura, 
              organizada y justa.
            </p>
            <p className="text-cuerpo text-tinta-suave">
              Trabajamos junto a gestores autorizados que conocen tu zona, 
              optimizando sus rutas para que recojan más material en menos tiempo.
              Eliminamos las dudas: cada recolección queda registrada digitalmente 
              con su peso exacto, asegurando puntos justos para ti y trazabilidad 
              real para el gestor. Lo que antes terminaba en la calle o en un relleno 
              hoy se convierte en oportunidades económicas locales y en recompensas 
              reales para los ciudadanos..
            </p>
          </div>
        </MarcoPagina>
      </section>
    </>
  );
}
