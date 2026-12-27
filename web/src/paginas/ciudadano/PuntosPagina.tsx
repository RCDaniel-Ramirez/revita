import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MENSAJE_RATE_LIMIT, esErrorApi, mensajeDeError } from '../../api/clienteHttp';
import { obtenerHistorialPuntos } from '../../api/puntos';
import type { HistorialPuntos, TipoMovimiento } from '../../api/tipos';
import { formatearNumero } from '../../utilidades/formato';
import { EncabezadoPublico } from '../../componentes/layout/EncabezadoPublico';
import { MarcoPagina } from '../../componentes/layout/MarcoPagina';
import { ListaMovimientos } from '../../componentes/puntos/ListaMovimientos';
import { SaldoDestacado } from '../../componentes/puntos/SaldoDestacado';
import { clasesBoton } from '../../componentes/ui/Boton';
import { EstadoCarga } from '../../componentes/ui/EstadoCarga';
import { EstadoError } from '../../componentes/ui/EstadoError';
import { EstadoVacio } from '../../componentes/ui/EstadoVacio';
import { Paginacion } from '../../componentes/ui/Paginacion';
import { Selector } from '../../componentes/ui/Selector';

const LIMITE_MOVIMIENTOS = 20;

function esErrorAbortado(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'name' in error &&
    (error as { name?: unknown }).name === 'AbortError'
  );
}

function mensajeErrorHistorial(error: unknown): string {
  if (esErrorApi(error) && error.estado === 429) return MENSAJE_RATE_LIMIT;
  return mensajeDeError(error, 'No se pudo cargar el historial de puntos.');
}

/**
 * `/puntos` — Saldo e historial (web/DISENO.md §7.5, RF15).
 * Muestra saldo, filtro por tipo (Todos/GANADO/CANJEADO), movimientos paginados
 * y estados explícitos de carga, vacío y error con reintento.
 */
export function PuntosPagina() {
  const [filtro, setFiltro] = useState<TipoMovimiento | undefined>(undefined);
  const [pagina, setPagina] = useState(1);
  const [intento, setIntento] = useState(0);
  const [datos, setDatos] = useState<HistorialPuntos | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controlador = new AbortController();
    let activo = true;

    setCargando(true);
    setError(null);

    obtenerHistorialPuntos(
      { tipo: filtro, page: pagina, limit: LIMITE_MOVIMIENTOS },
      controlador.signal,
    ).then(
      (resultado) => {
        if (!activo) return;
        setDatos(resultado);
        setCargando(false);
      },
      (fallo: unknown) => {
        if (!activo || esErrorAbortado(fallo)) return;
        setError(mensajeErrorHistorial(fallo));
        setCargando(false);
      },
    );

    return () => {
      activo = false;
      controlador.abort();
    };
  }, [filtro, pagina, intento]);

  const recargar = useCallback(() => {
    setIntento((valor) => valor + 1);
  }, []);

  const manejarFiltro = (valor: TipoMovimiento | undefined) => {
    setFiltro(valor);
    setPagina(1);
  };

  const totalPaginas = datos
    ? Math.max(1, Math.ceil(datos.total / Math.max(1, datos.limit)))
    : 1;
  const total = datos?.total ?? 0;
  const contador = `${formatearNumero(total, { maximumFractionDigits: 0 })} ${
    total === 1 ? 'movimiento' : 'movimientos'
  }`;

  let contenido;
  if (cargando) {
    contenido = (
      <div className="space-y-6" aria-busy="true">
        <EstadoCarga forma="panel" etiqueta="Cargando saldo…" />
        <EstadoCarga forma="fila" cantidad={5} etiqueta="Cargando movimientos…" />
      </div>
    );
  } else if (error !== null) {
    contenido = <EstadoError mensaje={error} alReintentar={recargar} />;
  } else if (datos === null || datos.items.length === 0) {
    contenido = (
      <div className="space-y-6">
        {datos !== null ? <SaldoDestacado saldo={datos.saldoPuntos} /> : null}
        {filtro === undefined ? (
          <EstadoVacio
            icono="puntos"
            titulo="Aún no tienes movimientos"
            descripcion="Cuando recojas o canjes puntos, verás el historial aquí."
            accion={
              <div className="flex flex-col gap-3 sm:flex-row">
                <Link
                  to="/reportes/nuevo"
                  className={clasesBoton({ variante: 'primario', tamano: 'md' })}
                >
                  Crear reporte
                </Link>
                <Link
                  to="/recompensas"
                  className={clasesBoton({ variante: 'secundario', tamano: 'md' })}
                >
                  Ver recompensas
                </Link>
              </div>
            }
          />
        ) : (
          <EstadoVacio
            icono="filtro"
            titulo="No hay movimientos con este filtro"
            descripcion="Prueba con otro tipo de movimiento o vuelve a ver todos."
            accion={
              <Link
                to="/recompensas"
                className={clasesBoton({ variante: 'secundario', tamano: 'md' })}
              >
                Ver recompensas
              </Link>
            }
          />
        )}
      </div>
    );
  } else {
    contenido = (
      <div className="space-y-6">
        <SaldoDestacado saldo={datos.saldoPuntos} />
        <ListaMovimientos movimientos={datos.items} />
        {totalPaginas > 1 ? (
          <Paginacion
            pagina={pagina}
            totalPaginas={totalPaginas}
            alCambiar={setPagina}
            ariaLabel="Paginación de movimientos"
          />
        ) : null}
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-fondo">
      <EncabezadoPublico />
      <main className="flex-1">
        <MarcoPagina>
          <section className="mx-auto w-full max-w-2xl py-12">
            <p className="text-etiqueta uppercase text-tinta-tenue">Ciudadano</p>
            <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h1 className="text-h1">Mis puntos</h1>
              {!cargando && error === null && datos !== null ? (
                <p className="text-cuerpo-sm tabular-nums text-tinta-suave" aria-live="polite">
                  {contador}
                </p>
              ) : null}
            </div>

            <div className="mt-6 w-full sm:max-w-xs">
              <Selector
                etiqueta="Filtrar por tipo"
                etiquetaOculta
                icono="filtro"
                textoInicial="Todos"
                opciones={[
                  { valor: 'GANADO', etiqueta: 'GANADO' },
                  { valor: 'CANJEADO', etiqueta: 'CANJEADO' },
                ]}
                value={filtro ?? ''}
                onChange={(evento) => {
                  const valor = evento.target.value;
                  manejarFiltro(valor === '' ? undefined : (valor as TipoMovimiento));
                }}
              />
            </div>

            <div className="mt-6">{contenido}</div>
          </section>
        </MarcoPagina>
      </main>
    </div>
  );
}
