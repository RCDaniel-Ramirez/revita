import { useEffect, useState } from 'react';
import { resolverUrlArchivo } from '../../api/clienteHttp';
import { Icono } from '../ui/iconos';

/**
 * Fotografía de un reporte (web/DISENO.md §7.3 y §7.4).
 * - Muestra `fotoUrl` resuelta contra el origen de la API en proporción 1:1.
 * - Si falta la URL o falla la carga, muestra un bloque `superficie-receso`
 *   con el icono `camara` y el mismo texto alternativo descriptivo.
 */

export interface PropsFotoReporte {
  fotoUrl: string | null | undefined;
  alt: string;
  className?: string;
}

export function FotoReporte({ fotoUrl, alt, className }: PropsFotoReporte) {
  const url = resolverUrlArchivo(fotoUrl);
  const [fallo, setFallo] = useState(false);

  useEffect(() => {
    setFallo(false);
  }, [url]);

  const mostrarRespaldo = url === '' || fallo;

  return (
    <div
      className={`relative aspect-square overflow-hidden rounded-sm border border-borde bg-superficie-receso ${
        className ?? 'w-full'
      }`}
    >
      {mostrarRespaldo ? (
        <span
          role="img"
          aria-label={alt}
          className="flex h-full w-full items-center justify-center text-tinta-tenue"
        >
          <Icono nombre="camara" tamano={32} />
        </span>
      ) : (
        <img
          src={url}
          alt={alt}
          loading="lazy"
          decoding="async"
          onError={() => setFallo(true)}
          className="h-full w-full object-cover"
        />
      )}
    </div>
  );
}
