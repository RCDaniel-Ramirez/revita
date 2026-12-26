import { appMovil } from '../../api/recursos';
import { MarcoPagina } from '../layout/MarcoPagina';
import { Boton } from '../ui/Boton';

/**
 * Banner "Descarga nuestra app móvil" (web/DISENO.md §6.6).
 * Sin URLs de tienda inventadas: el botón queda deshabilitado como
 * "Próximamente" y la nota lo explica.
 */
export function BannerApp() {
  return (
    <section
      id="app"
      className="scroll-mt-20 border-y border-borde bg-superficie-receso py-16 md:py-24"
    >
      <MarcoPagina>
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <p className="mt-8 text-etiqueta uppercase text-tinta-tenue">
            LLÉVALA EN TU BOLSILLO
            </p>
            <h2 className="text-h2 text-tinta">Reciclar es más fácil desde tu celular</h2>
            <p className="mt-3 max-w-prose text-cuerpo text-tinta-suave">
              Reporta tus materiales en segundos con la cámara, consulta el estado 
              de tu recolección en tiempo real y revisa cuántos puntos llevas 
              acumulados desde cualquier lugar..
            </p>
            <Boton
              variante="primario"
              tamano="lg"
              disabled
              className="mt-6 w-full sm:w-auto"
            >
              Próximamente
            </Boton>
            <p className="mt-2 text-cuerpo-sm text-tinta-tenue">
              Enlaces de tienda próximamente.
            </p>
          </div>
          <div className="lg:col-span-4">
            <img
              src={appMovil}
              alt="Vista de la aplicación móvil de ReVita"
              loading="lazy"
              decoding="async"
              className="h-56 w-full rounded object-cover sm:h-64 lg:h-72"
            />
          </div>
        </div>
      </MarcoPagina>
    </section>
  );
}
