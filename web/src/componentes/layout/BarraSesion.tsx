import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import type { Rol, UsuarioPublico } from '../../api/tipos';
import { useSesion } from '../../sesion/useSesion';
import { clasesBoton, Boton } from '../ui/Boton';
import { Icono } from '../ui/iconos';

/**
 * Enlaces y estado de sesión de la barra superior (web/DISENO.md §5.11 y §7.10).
 * - Visitante: CTAs "Ingresar" y "Registrarse".
 * - CIUDADANO: Tablero, Mis reportes, Puntos, Recompensas, Perfil.
 * - GESTOR: Tablero, Recolecciones, Perfil.
 * - ADMIN: Tablero, Usuarios, Catálogos, Perfil.
 * - Sesión activa: nombre/rol enlaza a perfil + botón "Cerrar sesión".
 */

export interface EnlaceNavegacion {
  etiqueta: string;
  /** Ruta interna (`/reportes`) o ancla de la landing (`#tablero`). */
  destino: string;
}

export const ENLACES_LANDING: EnlaceNavegacion[] = [
  { etiqueta: 'Tablero', destino: '#tablero' },
  { etiqueta: 'Guía de bolsas', destino: '#guia' },
  { etiqueta: 'App', destino: '#app' },
];

export function enlacesPorRol(rol: Rol | null): EnlaceNavegacion[] {
  if (rol === null) return [];
  if (rol === 'CIUDADANO') {
    return [
      { etiqueta: 'Tablero', destino: '/' },
      { etiqueta: 'Mis reportes', destino: '/reportes' },
      { etiqueta: 'Puntos', destino: '/puntos' },
      { etiqueta: 'Recompensas', destino: '/recompensas' },
      { etiqueta: 'Perfil', destino: '/perfil' },
    ];
  }
  if (rol === 'GESTOR') {
    return [
      { etiqueta: 'Tablero', destino: '/' },
      { etiqueta: 'Recolecciones', destino: '/recolecciones' },
      { etiqueta: 'Perfil', destino: '/perfil' },
    ];
  }
  // ADMIN
  return [
    { etiqueta: 'Tablero', destino: '/' },
    { etiqueta: 'Usuarios', destino: '/admin/usuarios' },
    { etiqueta: 'Catálogos', destino: '/admin/catalogos' },
    { etiqueta: 'Perfil', destino: '/perfil' },
  ];
}

const CLASE_ENLACE_ESCRITORIO =
  'relative inline-flex min-h-11 items-center text-cuerpo-sm font-semibold text-tinta-suave underline-offset-4 transition-colors duration-corta hover:text-tinta hover:underline hover:decoration-acento hover:decoration-2 focus-visible:outline-anillo focus-visible:underline focus-visible:decoration-acento focus-visible:decoration-2 aria-[current=page]:text-tinta aria-[current=page]:underline aria-[current=page]:decoration-acento aria-[current=page]:decoration-2';

const CLASE_ENLACE_MOVIL =
  'flex min-h-12 items-center rounded-sm px-2 text-cuerpo font-semibold text-tinta-suave transition-colors duration-corta hover:bg-superficie-receso hover:text-tinta focus-visible:outline-anillo aria-[current=page]:bg-superficie-receso aria-[current=page]:text-tinta';

export type VarianteBarraSesion = 'escritorio' | 'movil';

export interface PropsBarraSesion {
  /** Si se omite, los enlaces se derivan del rol de la sesión. */
  enlaces?: EnlaceNavegacion[];
  variante?: VarianteBarraSesion;
  /** Se invoca al pulsar cualquier enlace o acción (cierra el menú móvil). */
  alNavegar?: () => void;
  className?: string;
}

function EnlacesBarra({
  enlaces,
  esMovil,
  alNavegar,
}: {
  enlaces: EnlaceNavegacion[];
  esMovil: boolean;
  alNavegar?: () => void;
}) {
  if (enlaces.length === 0) return null;
  return (
    <nav
      aria-label={esMovil ? 'Navegación móvil' : 'Principal'}
      className={esMovil ? 'flex flex-col' : 'flex items-center gap-3 lg:gap-5'}
    >
      {enlaces.map((enlace) => {
        const clase = esMovil ? CLASE_ENLACE_MOVIL : CLASE_ENLACE_ESCRITORIO;
        if (enlace.destino.startsWith('#')) {
          return (
            <a
              key={enlace.destino}
              href={enlace.destino}
              onClick={alNavegar}
              className={clase}
            >
              {enlace.etiqueta}
            </a>
          );
        }
        return (
          <NavLink
            key={enlace.destino}
            to={enlace.destino}
            end={enlace.destino === '/'}
            onClick={alNavegar}
            className={clase}
          >
            {enlace.etiqueta}
          </NavLink>
        );
      })}
    </nav>
  );
}

function EtiquetaSesion({
  usuario,
  esMovil,
  alNavegar,
}: {
  usuario: UsuarioPublico;
  esMovil: boolean;
  alNavegar?: () => void;
}) {
  return (
    <Link
      to="/perfil"
      onClick={alNavegar}
      aria-label={`Ir a mi perfil (${usuario.nombre})`}
      title={usuario.nombre}
      className={`flex min-w-0 items-center gap-1.5 rounded-sm text-etiqueta text-tinta-tenue transition-colors duration-corta hover:text-tinta focus-visible:outline-anillo${
        esMovil ? ' min-h-11 px-2' : ' min-h-11'
      }`}
    >
      <Icono nombre="usuario" tamano={16} />
      {/* En escritorio angosto (md) se muestra solo el rol; el nombre vuelve en lg. */}
      <span
        className={`max-w-[8rem] truncate normal-case font-semibold text-tinta${
          esMovil ? '' : ' hidden lg:inline'
        }`}
      >
        {usuario.nombre}
      </span>
      <span
        aria-hidden="true"
        className={esMovil ? undefined : 'hidden lg:inline'}
      >
        ·
      </span>
      <span className="shrink-0 uppercase">{usuario.rol}</span>
    </Link>
  );
}

export function BarraSesion({
  enlaces,
  variante = 'escritorio',
  alNavegar,
  className,
}: PropsBarraSesion) {
  const { usuario, cargando, cerrarSesion } = useSesion();
  const [saliendo, setSaliendo] = useState(false);
  const esMovil = variante === 'movil';

  if (cargando) {
    return (
      <div
        aria-hidden="true"
        className={`flex items-center${esMovil ? ' p-4' : ''}${
          className ? ` ${className}` : ''
        }`}
      >
        <span className="inline-block h-4 w-24 animate-pulso-carga rounded-sm bg-superficie-receso motion-reduce:animate-none" />
      </div>
    );
  }

  const enlacesFinales =
    enlaces ?? (usuario !== null ? enlacesPorRol(usuario.rol) : []);
  const hayEnlaces = enlacesFinales.length > 0;

  const manejarCerrarSesion = (): void => {
    if (saliendo) return;
    setSaliendo(true);
    void cerrarSesion().finally(() => {
      setSaliendo(false);
      alNavegar?.();
    });
  };

  const claseBloqueSecundario = esMovil
    ? `flex flex-col gap-2${hayEnlaces ? ' mt-2 border-t border-borde pt-3' : ''}`
    : 'flex items-center gap-2 lg:gap-3';

  return (
    <div
      className={
        esMovil
          ? `flex flex-col gap-1 p-4${className ? ` ${className}` : ''}`
          : `flex items-center gap-4 lg:gap-6${className ? ` ${className}` : ''}`
      }
    >
      <EnlacesBarra
        enlaces={enlacesFinales}
        esMovil={esMovil}
        alNavegar={alNavegar}
      />

      {usuario !== null ? (
        <div className={claseBloqueSecundario}>
          <EtiquetaSesion usuario={usuario} esMovil={esMovil} alNavegar={alNavegar} />
          <Boton
            variante="fantasma"
            tamano="md"
            icono="salir"
            cargando={saliendo}
            textoCargando="Saliendo…"
            onClick={manejarCerrarSesion}
            className={esMovil ? 'w-full justify-start' : undefined}
          >
            Cerrar sesión
          </Boton>
        </div>
      ) : (
        <div className={claseBloqueSecundario}>
          <Link
            to="/login"
            onClick={alNavegar}
            className={clasesBoton({
              variante: 'secundario',
              tamano: 'md',
              className: esMovil ? 'w-full' : undefined,
            })}
          >
            Ingresar
          </Link>
          <Link
            to="/registro"
            onClick={alNavegar}
            className={clasesBoton({
              variante: 'primario',
              tamano: 'md',
              className: esMovil ? 'w-full' : undefined,
            })}
          >
            Registrarse
          </Link>
        </div>
      )}
    </div>
  );
}
