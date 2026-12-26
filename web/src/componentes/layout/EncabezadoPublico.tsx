import { useEffect, useId, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { logoSinLema } from '../../api/recursos';
import { useSesion } from '../../sesion/useSesion';
import { clasesBoton, Boton } from '../ui/Boton';
import { Icono } from '../ui/iconos';
import { ENLACES_LANDING, enlacesPorRol, type EnlaceNavegacion } from './BarraSesion';

const CLASE_ENLACE_CENTRO =
  'inline-flex min-h-11 items-center whitespace-nowrap text-sm font-medium text-tinta-suave transition-colors duration-corta hover:text-tinta focus-visible:outline-anillo aria-[current=page]:text-tinta';

const CLASE_ENLACE_MOVIL =
  'flex min-h-12 items-center whitespace-nowrap rounded-sm px-2 text-cuerpo font-semibold text-tinta-suave transition-colors duration-corta hover:bg-superficie-receso hover:text-tinta focus-visible:outline-anillo aria-[current=page]:bg-superficie-receso aria-[current=page]:text-tinta';

function EnlaceNav({
  enlace,
  className,
  alNavegar,
}: {
  enlace: EnlaceNavegacion;
  className: string;
  alNavegar?: () => void;
}) {
  if (enlace.destino.startsWith('#')) {
    return (
      <a href={enlace.destino} onClick={alNavegar} className={className}>
        {enlace.etiqueta}
      </a>
    );
  }
  return (
    <NavLink
      to={enlace.destino}
      end={enlace.destino === '/'}
      onClick={alNavegar}
      className={className}
    >
      {enlace.etiqueta}
    </NavLink>
  );
}

/**
 * Barra superior (web/DISENO.md §5.11): 3 zonas separadas en escritorio
 * (marca / navegación / sesión) y menú colapsable en < lg.
 */
export function EncabezadoPublico() {
  const ubicacion = useLocation();
  const { usuario, cargando, cerrarSesion } = useSesion();
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [saliendo, setSaliendo] = useState(false);
  const idPanel = useId();
  const botonMenuRef = useRef<HTMLButtonElement | null>(null);
  const esLanding = ubicacion.pathname === '/';

  useEffect(() => {
    setMenuAbierto(false);
  }, [ubicacion.pathname, ubicacion.hash]);

  useEffect(() => {
    if (!menuAbierto) return undefined;
    const alPulsarTecla = (evento: KeyboardEvent): void => {
      if (evento.key === 'Escape') {
        evento.preventDefault();
        setMenuAbierto(false);
        botonMenuRef.current?.focus();
      }
    };
    document.addEventListener('keydown', alPulsarTecla);
    return () => document.removeEventListener('keydown', alPulsarTecla);
  }, [menuAbierto]);

  const enlacesCentro: EnlaceNavegacion[] = esLanding
    ? [
        ...ENLACES_LANDING,
        ...(usuario !== null && !cargando && usuario.rol === 'CIUDADANO'
          ? [{ etiqueta: 'Mis reportes', destino: '/reportes' as const }]
          : []),
        ...(usuario !== null && !cargando && usuario.rol === 'GESTOR'
          ? [{ etiqueta: 'Recolecciones', destino: '/recolecciones' as const }]
          : []),
        ...(usuario !== null && !cargando && usuario.rol === 'ADMIN'
          ? [{ etiqueta: 'Usuarios', destino: '/admin/usuarios' as const }]
          : []),
      ]
    : usuario !== null && !cargando
      ? enlacesPorRol(usuario.rol)
      : [];

  // El perfil ya se muestra en la zona de sesión; se evita duplicarlo en la nav.
  const enlacesNav = enlacesCentro.filter(
    (enlace) => !(usuario !== null && !cargando && enlace.destino === '/perfil'),
  );

  const manejarCerrarSesion = (): void => {
    if (saliendo) return;
    setSaliendo(true);
    void cerrarSesion().finally(() => {
      setSaliendo(false);
      setMenuAbierto(false);
    });
  };

  return (
    <header className="sticky top-0 z-40 border-b border-borde bg-superficie">
      <div className="mx-auto flex h-[72px] max-w-contenedor items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        {/* Izquierda: marca */}
        <Link
          to="/"
          aria-label="Reciclaje por Barrio — inicio"
          className="inline-flex min-h-11 shrink-0 items-center rounded-sm focus-visible:outline-anillo"
        >
          <img
            src={logoSinLema}
            alt="Reciclaje por Barrio — logo"
            decoding="async"
            className="h-10 w-auto mix-blend-multiply"
          />
        </Link>

        {/* Centro: navegación (solo escritorio) */}
        <nav
          aria-label="Principal"
          className="hidden min-w-0 flex-1 items-center justify-center gap-6 lg:flex"
        >
          {enlacesNav.map((enlace) => (
            <EnlaceNav
              key={enlace.destino}
              enlace={enlace}
              className={CLASE_ENLACE_CENTRO}
            />
          ))}
        </nav>

        {/* Derecha: sesión (solo escritorio) */}
        <div className="hidden shrink-0 items-center gap-4 lg:flex">
          {cargando ? (
            <span
              aria-hidden="true"
              className="inline-block h-4 w-24 animate-pulso-carga rounded-sm bg-superficie-receso motion-reduce:animate-none"
            />
          ) : usuario !== null ? (
            <>
              <Link
                to="/perfil"
                aria-label={`Ir a mi perfil (${usuario.nombre})`}
                title={usuario.nombre}
                className="inline-flex min-h-11 max-w-[14rem] items-center gap-2 whitespace-nowrap rounded-sm border border-borde bg-superficie px-3 text-sm font-medium text-tinta transition-colors duration-corta hover:bg-superficie-receso focus-visible:outline-anillo"
              >
                <Icono nombre="usuario" tamano={16} className="shrink-0 text-tinta-suave" />
                <span className="truncate">{usuario.nombre}</span>
                <span className="hidden shrink-0 text-etiqueta uppercase text-tinta-tenue xl:inline">
                  {usuario.rol}
                </span>
              </Link>
              <span aria-hidden="true" className="h-5 w-px bg-borde" />
              <Boton
                variante="fantasma"
                tamano="md"
                icono="salir"
                cargando={saliendo}
                textoCargando="Saliendo…"
                onClick={manejarCerrarSesion}
                className="whitespace-nowrap"
              >
                Cerrar sesión
              </Boton>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className={clasesBoton({
                  variante: 'secundario',
                  tamano: 'md',
                  className: 'whitespace-nowrap',
                })}
              >
                Ingresar
              </Link>
              <Link
                to="/registro"
                className={clasesBoton({
                  variante: 'primario',
                  tamano: 'md',
                  className: 'whitespace-nowrap',
                })}
              >
                Registrarse
              </Link>
            </>
          )}
        </div>

        {/* Móvil/tablet: menú colapsable */}
        <button
          ref={botonMenuRef}
          type="button"
          aria-expanded={menuAbierto}
          aria-controls={idPanel}
          aria-label={menuAbierto ? 'Cerrar menú' : 'Abrir menú'}
          onClick={() => setMenuAbierto((abierto) => !abierto)}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-sm text-tinta transition-colors duration-corta hover:bg-superficie-receso focus-visible:outline-anillo lg:hidden"
        >
          <Icono nombre={menuAbierto ? 'cerrar' : 'menu'} tamano={24} />
        </button>
      </div>

      {menuAbierto ? (
        <div
          id={idPanel}
          className="absolute inset-x-0 top-full border-y border-borde bg-superficie lg:hidden"
        >
          <div className="flex flex-col gap-1 p-4">
            {enlacesNav.length > 0 ? (
              <nav aria-label="Navegación móvil" className="flex flex-col">
                {enlacesNav.map((enlace) => (
                  <EnlaceNav
                    key={enlace.destino}
                    enlace={enlace}
                    className={CLASE_ENLACE_MOVIL}
                    alNavegar={() => setMenuAbierto(false)}
                  />
                ))}
              </nav>
            ) : null}

            {cargando ? null : usuario !== null ? (
              <div className={`flex flex-col gap-2 ${enlacesNav.length > 0 ? 'mt-2 border-t border-borde pt-3' : ''}`}>
                <Link
                  to="/perfil"
                  onClick={() => setMenuAbierto(false)}
                  aria-label={`Ir a mi perfil (${usuario.nombre})`}
                  className="flex min-h-11 items-center gap-2 whitespace-nowrap rounded-sm px-2 text-cuerpo-sm font-semibold text-tinta transition-colors duration-corta hover:bg-superficie-receso focus-visible:outline-anillo"
                >
                  <Icono nombre="usuario" tamano={16} className="text-tinta-suave" />
                  <span className="truncate">{usuario.nombre}</span>
                  <span className="text-etiqueta uppercase text-tinta-tenue">{usuario.rol}</span>
                </Link>
                <Boton
                  variante="fantasma"
                  tamano="md"
                  icono="salir"
                  cargando={saliendo}
                  textoCargando="Saliendo…"
                  onClick={manejarCerrarSesion}
                  className="w-full justify-start whitespace-nowrap"
                >
                  Cerrar sesión
                </Boton>
              </div>
            ) : (
              <div className={`flex flex-col gap-2 ${enlacesNav.length > 0 ? 'mt-2 border-t border-borde pt-3' : ''}`}>
                <Link
                  to="/login"
                  onClick={() => setMenuAbierto(false)}
                  className={clasesBoton({ variante: 'secundario', tamano: 'md', className: 'w-full' })}
                >
                  Ingresar
                </Link>
                <Link
                  to="/registro"
                  onClick={() => setMenuAbierto(false)}
                  className={clasesBoton({ variante: 'primario', tamano: 'md', className: 'w-full' })}
                >
                  Registrarse
                </Link>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}
