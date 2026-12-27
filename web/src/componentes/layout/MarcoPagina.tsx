import type { ReactNode } from 'react';

/** Contenedor central de 1152 px con los márgenes laterales de DISENO §2.4. */

export interface PropsMarcoPagina {
  children: ReactNode;
  className?: string;
}

export function MarcoPagina({ children, className }: PropsMarcoPagina) {
  return (
    <div
      className={`mx-auto w-full max-w-contenedor px-4 sm:px-6 lg:px-8${
        className ? ` ${className}` : ''
      }`}
    >
      {children}
    </div>
  );
}
