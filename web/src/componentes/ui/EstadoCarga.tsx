/**
 * Skeletons de carga (web/DISENO.md §5.6).
 * Pulso de opacidad 0.6→1 en 1200 ms, estático con `prefers-reduced-motion`.
 */

export type FormaEstadoCarga =
  | 'linea'
  | 'panel'
  | 'cifra'
  | 'tarjeta'
  | 'fila'
  | 'tablero';

export interface PropsEstadoCarga {
  forma?: FormaEstadoCarga;
  cantidad?: number;
  etiqueta?: string;
  className?: string;
}

const CLASES_BLOQUE =
  'animate-pulso-carga rounded-sm bg-superficie-receso motion-reduce:animate-none';

function Bloque({ className = '' }: { className?: string }) {
  return <div aria-hidden="true" className={`${CLASES_BLOQUE} ${className}`} />;
}

function LineaCarga() {
  return (
    <div className="space-y-2">
      <Bloque className="h-4 w-full" />
      <Bloque className="h-4 w-5/6" />
    </div>
  );
}

function PanelCarga() {
  return (
    <div className="space-y-3 rounded-sm border border-borde bg-superficie p-4">
      <Bloque className="h-5 w-1/3" />
      <Bloque className="h-4 w-full" />
      <Bloque className="h-4 w-5/6" />
      <Bloque className="h-4 w-2/3" />
    </div>
  );
}

function CifraCarga() {
  return (
    <div className="space-y-2">
      <Bloque className="h-14 w-2/3" />
      <Bloque className="h-4 w-1/3" />
    </div>
  );
}

function TarjetaCarga() {
  return (
    <div className="space-y-3 rounded-sm border border-borde bg-superficie p-4">
      <Bloque className="aspect-video w-full" />
      <Bloque className="h-5 w-3/4" />
      <Bloque className="h-4 w-1/2" />
    </div>
  );
}

function FilaCarga() {
  return (
    <div className="flex items-center gap-4 rounded-sm border border-borde bg-superficie p-4">
      <Bloque className="h-12 w-12 shrink-0" />
      <div className="min-w-0 flex-1 space-y-2">
        <Bloque className="h-4 w-2/3" />
        <Bloque className="h-3.5 w-1/3" />
      </div>
      <Bloque className="h-4 w-16 shrink-0" />
    </div>
  );
}

const ANCHOS_BARRA = ['w-3/4', 'w-2/3', 'w-1/2', 'w-1/3', 'w-1/4'];

function TableroCarga() {
  return (
    <div className="space-y-8">
      <div className="grid gap-6 sm:grid-cols-2">
        <CifraCarga />
        <CifraCarga />
      </div>
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <Bloque className="h-5 w-1/3" />
          {ANCHOS_BARRA.map((ancho, indice) => (
            <div key={indice} className="flex items-center gap-3">
              <Bloque className="h-4 w-28 shrink-0" />
              <Bloque className={`h-4 ${ancho}`} />
            </div>
          ))}
        </div>
        <div className="space-y-3 lg:col-span-5">
          <Bloque className="h-5 w-1/2" />
          <Bloque className="h-4 w-full" />
          <Bloque className="h-4 w-5/6" />
          <Bloque className="h-4 w-2/3" />
        </div>
      </div>
    </div>
  );
}

export function EstadoCarga({
  forma = 'linea',
  cantidad = 1,
  etiqueta = 'Cargando…',
  className,
}: PropsEstadoCarga) {
  const total = Math.max(1, cantidad);
  const elementos = Array.from({ length: total }, (_, indice) => {
    switch (forma) {
      case 'tarjeta':
        return <TarjetaCarga key={indice} />;
      case 'fila':
        return <FilaCarga key={indice} />;
      case 'panel':
        return <PanelCarga key={indice} />;
      case 'cifra':
        return <CifraCarga key={indice} />;
      case 'tablero':
        return <TableroCarga key={indice} />;
      case 'linea':
      default:
        return <LineaCarga key={indice} />;
    }
  });

  return (
    <div
      role="status"
      aria-busy="true"
      className={className ?? 'space-y-4'}
    >
      <span className="sr-only">{etiqueta}</span>
      {elementos}
    </div>
  );
}
