import type { ReactNode, SVGProps } from 'react';

/**
 * Set propio de 25 iconos SVG (web/DISENO.md §4.1).
 * Trazo 1.5, viewBox 0 0 24 24, `currentColor`, sin emojis ni librerías externas.
 * Por defecto son decorativos (`aria-hidden="true"`); si reciben `titulo`, se
 * exponen como `role="img"` con `<title>`.
 */

export type NombreIcono =
  | 'hoja'
  | 'calendario'
  | 'camara'
  | 'ubicacion'
  | 'puntos'
  | 'regalo'
  | 'usuario'
  | 'salir'
  | 'flecha-izq'
  | 'flecha-der'
  | 'chevron-abajo'
  | 'menu'
  | 'cerrar'
  | 'error'
  | 'exito'
  | 'alerta'
  | 'info'
  | 'reintentar'
  | 'subir'
  | 'bolsa'
  | 'reciclar'
  | 'filtro'
  | 'ojo'
  | 'chevron-izq'
  | 'chevron-der';

export type TamanoIcono = 14 | 16 | 20 | 24 | 32;

const CLASES_TAMANO: Record<TamanoIcono, string> = {
  14: 'h-3.5 w-3.5',
  16: 'h-4 w-4',
  20: 'h-5 w-5',
  24: 'h-6 w-6',
  32: 'h-8 w-8',
};

const CONTENIDO: Record<NombreIcono, ReactNode> = {
  hoja: (
    <>
      <path d="M5 19C5 11 10 5 19 5c0 9-6 14-14 14Z" />
      <path d="M5 19l8-8" />
    </>
  ),
  calendario: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M8 3v4M16 3v4M3 10h18" />
      <path d="M8 14h2M14 14h2M8 17h2M14 17h2" />
    </>
  ),
  camara: (
    <>
      <path d="M3 8a2 2 0 0 1 2-2h2l1.5-2h7L17 6h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8Z" />
      <circle cx="12" cy="13" r="3.5" />
    </>
  ),
  ubicacion: (
    <>
      <path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11Z" />
      <circle cx="12" cy="10" r="2.5" />
    </>
  ),
  puntos: (
    <path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.8 1-6.1-4.4-4.3 6.1-.9L12 3Z" />
  ),
  regalo: (
    <>
      <rect x="3" y="8" width="18" height="4" rx="1" />
      <path d="M5 12v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8M12 8v13" />
      <path d="M12 8S11 3 8 3a2 2 0 0 0 0 4h4ZM12 8s1-5 4-5a2 2 0 0 1 0 4h-4Z" />
    </>
  ),
  usuario: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4 3.6-6 8-6s8 2 8 6" />
    </>
  ),
  salir: (
    <>
      <path d="M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h5" />
      <path d="M15 16l4-4-4-4M19 12H9" />
    </>
  ),
  'flecha-izq': <path d="M19 12H5M11 6l-6 6 6 6" />,
  'flecha-der': <path d="M5 12h14M13 6l6 6-6 6" />,
  'chevron-abajo': <path d="m6 9 6 6 6-6" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  cerrar: <path d="M6 6l12 12M18 6 6 18" />,
  error: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m9 9 6 6M15 9l-6 6" />
    </>
  ),
  exito: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m8 12.3 2.8 2.8L16 9.5" />
    </>
  ),
  alerta: (
    <>
      <path d="M12 4 3 20h18L12 4Z" />
      <path d="M12 10v4M12 17h.01" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 8h.01" />
    </>
  ),
  reintentar: (
    <>
      <path d="M21 12a9 9 0 1 1-2.64-6.36" />
      <path d="M21 3v6h-6" />
    </>
  ),
  subir: <path d="M12 16V4M7 9l5-5 5 5M4 20h16" />,
  bolsa: (
    <>
      <path d="M6 8c0-1 .7-2 2-2h8c1.3 0 2 1 2 2l1 12H5L6 8Z" />
      <path d="M9 6V5a3 3 0 0 1 6 0v1" />
    </>
  ),
  reciclar: (
    <>
      {/* Tres flechas alrededor de un triángulo. */}
      <path d="M4.5 16.4 8.4 9M8.8 12.6 8.4 9 5.2 10.7" />
      <path d="M14.2 7.6 18.2 15.4M18.6 11.8 18.2 15.4 15 13.6" />
      <path d="M16.2 19H7.8M10.6 17.2 7.8 19l2.8 1.8" />
    </>
  ),
  filtro: <path d="M4 5h16l-6.2 7.2V19l-3.6 1.8v-8.6L4 5Z" />,
  ojo: (
    <>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  'chevron-izq': <path d="m15 6-6 6 6 6" />,
  'chevron-der': <path d="m9 6 6 6-6 6" />,
};

export const NOMBRES_ICONOS = Object.keys(CONTENIDO) as NombreIcono[];

export interface PropsIcono
  extends Omit<
    SVGProps<SVGSVGElement>,
    | 'children'
    | 'viewBox'
    | 'fill'
    | 'stroke'
    | 'strokeWidth'
    | 'strokeLinecap'
    | 'strokeLinejoin'
  > {
  nombre: NombreIcono;
  /** 14 px (etiquetas), 20 px (base), 24 px, 32 px (estados vacíos/errores). */
  tamano?: TamanoIcono;
  /** Si se indica, el icono deja de ser decorativo y se anuncia con este texto. */
  titulo?: string;
}

export function Icono({
  nombre,
  tamano = 20,
  titulo,
  className,
  ...resto
}: PropsIcono) {
  const clases = `${CLASES_TAMANO[tamano]} shrink-0${className ? ` ${className}` : ''}`;
  const atributosComunes = {
    xmlns: 'http://www.w3.org/2000/svg',
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.5,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className: clases,
    ...resto,
  };

  if (titulo) {
    return (
      <svg {...atributosComunes} role="img" aria-label={titulo}>
        <title>{titulo}</title>
        {CONTENIDO[nombre]}
      </svg>
    );
  }

  return (
    <svg {...atributosComunes} aria-hidden="true" focusable="false">
      {CONTENIDO[nombre]}
    </svg>
  );
}
