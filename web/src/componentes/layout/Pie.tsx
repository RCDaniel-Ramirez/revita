import { Link } from 'react-router-dom';
import { icono, paisajeLimpio } from '../../api/recursos';
import { useSesion } from '../../sesion/useSesion';

/**
 * Pie de página (web/DISENO.md §6.7): foto de fondo con velo oscuro
 * `rgba(23, 32, 26, 0.88)` y texto blanco AA. Sin degradados.
 */

const CLASE_ENLACE =
  'inline-flex min-h-11 items-center text-left text-cuerpo-sm text-superficie underline-offset-4 transition-colors duration-corta hover:text-acento hover:underline hover:decoration-acento hover:decoration-2 focus-visible:outline-anillo-oscuro focus-visible:underline focus-visible:decoration-acento focus-visible:decoration-2';

export function Pie() {
  const { usuario } = useSesion();

  return (
    <footer className="relative overflow-hidden border-t border-[rgba(255,255,255,0.15)] bg-tinta text-superficie">
      <img
        src={paisajeLimpio}
        alt=""
        aria-hidden="true"
        loading="lazy"
        decoding="async"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[rgba(23,32,26,0.88)]"
      />

      <div className="relative mx-auto max-w-contenedor px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
          <div className="max-w-sm">
            <div className="flex items-center gap-3">
              <img
                src={icono}
                alt=""
                loading="lazy"
                decoding="async"
                className="h-10 w-10 shrink-0"
              />
              <p className="font-titular text-h2 text-superficie">ReVita</p>
            </div>
            <p className="mt-3 text-cuerpo-sm text-superficie">
              Reporta residuos reciclables y consulta lo que recicla tu barrio.
            </p>
          </div>

          <nav aria-label="Enlaces del pie" className="flex flex-col items-start">
            <h2 className="text-etiqueta uppercase text-acento">Enlaces</h2>
            <div className="mt-2 flex flex-col items-start">
              <Link to="/#tablero" className={CLASE_ENLACE}>
                Tablero
              </Link>
              <Link to="/#guia" className={CLASE_ENLACE}>
                Guía de bolsas
              </Link>
              <Link to="/#app" className={CLASE_ENLACE}>
                App
              </Link>
            </div>
          </nav>

          <nav aria-label="Cuenta" className="flex flex-col items-start">
            <h2 className="text-etiqueta uppercase text-acento">Cuenta</h2>
            <div className="mt-2 flex flex-col items-start">
              {usuario !== null ? (
                <Link to="/perfil" className={CLASE_ENLACE}>
                  Perfil
                </Link>
              ) : (
                <>
                  <Link to="/login" className={CLASE_ENLACE}>
                    Ingresar
                  </Link>
                  <Link to="/registro" className={CLASE_ENLACE}>
                    Registrarse
                  </Link>
                </>
              )}
            </div>
          </nav>

          <div className="flex flex-col items-start">
            <h2 className="text-etiqueta uppercase text-acento">Legal</h2>
            <Link
              to="/registro#tratamiento-datos"
              className={`${CLASE_ENLACE} mt-2`}
            >
              Tratamiento de datos personales — Ley 1581
            </Link>
          </div>
        </div>

        <p className="mt-12 border-t border-[rgba(255,255,255,0.15)] pt-6 text-cuerpo-sm text-superficie">
          ReVita — Reciclaje por Barrio
        </p>
      </div>
    </footer>
  );
}
