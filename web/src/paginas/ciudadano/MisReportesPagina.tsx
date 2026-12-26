import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { listarBarrios, listarMateriales } from '../../api/catalogo';
import {
  MENSAJE_RATE_LIMIT,
  esErrorApi,
  mensajeDeError,
} from '../../api/clienteHttp';
import { tomarFotoResiduos } from '../../api/recursos';
import { cancelarReporte, listarMisReportes } from '../../api/reportes';
import type {
  EstadoReporte,
  ListadoReportes,
  ReportePublico,
} from '../../api/tipos';
import { useSolicitud } from '../../ganchos/useSolicitud';
import { formatearNumero } from '../../utilidades/formato';
import { EncabezadoPublico } from '../../componentes/layout/EncabezadoPublico';
import { MarcoPagina } from '../../componentes/layout/MarcoPagina';
import { FiltroEstado } from '../../componentes/reportes/FiltroEstado';
import { TarjetaReporte } from '../../componentes/reportes/TarjetaReporte';
import { Aviso } from '../../componentes/ui/Aviso';
import { clasesBoton } from '../../componentes/ui/Boton';
import { Confirmacion } from '../../componentes/ui/Confirmacion';
import { EstadoCarga } from '../../componentes/ui/EstadoCarga';
import { EstadoError } from '../../componentes/ui/EstadoError';
import { EstadoVacio } from '../../componentes/ui/EstadoVacio';
import { Icono } from '../../componentes/ui/iconos';
import { Paginacion } from '../../componentes/ui/Paginacion';

const LIMITE_REPORTES = 20;

function esErrorAbortado(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'name' in error &&
    (error as { name?: unknown }).name === 'AbortError'
  );
}

/** Traduce el error de cancelación (`403`/`404`/`409`/`429`). */
function mensajeErrorCancelacion(error: unknown): string {
  if (!esErrorApi(error)) return mensajeDeError(error);
  if (error.estado === 429) return MENSAJE_RATE_LIMIT;
  if (error.estado === 409) {
    return error.message.trim() !== ''
      ? error.message
      : 'Solo se pueden cancelar reportes pendientes.';
  }
  return error.message;
}

/** Aviso de éxito opcional que llega desde `/reportes/nuevo` por `location.state`. */
function leerAvisoInicial(estado: unknown): string | null {
  if (typeof estado !== 'object' || estado === null) return null;
  const aviso = (estado as { aviso?: unknown }).aviso;
  return typeof aviso === 'string' && aviso.trim() !== '' ? aviso : null;
}

/**
 * `/reportes` — Mis reportes (web/DISENO.md §7.3, RF10).
 * Lista con paginación y filtro por estado; resuelve material y barrio desde
 * los catálogos (con respaldo `Material #ID` / `Barrio #ID`); permite cancelar
 * reportes `PENDIENTE` con confirmación y refresca la lista.
 */
export function MisReportesPagina() {
  const ubicacion = useLocation();
  const [avisoExito] = useState<string | null>(() =>
    leerAvisoInicial(ubicacion.state),
  );
  const [filtro, setFiltro] = useState<EstadoReporte | undefined>(undefined);
  const [pagina, setPagina] = useState(1);
  const [intento, setIntento] = useState(0);
  const [listado, setListado] = useState<ListadoReportes | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reporteACancelar, setReporteACancelar] =
    useState<ReportePublico | null>(null);
  const [cancelandoId, setCancelandoId] = useState<string | null>(null);
  const [errorCancelacion, setErrorCancelacion] = useState<string | null>(null);

  // Catálogos públicos en paralelo para resolver nombres; si fallan, la lista
  // sigue funcionando con los respaldos `Material #ID` / `Barrio #ID`.
  const { datos: materiales } = useSolicitud(listarMateriales);
  const { datos: barrios } = useSolicitud(listarBarrios);

  useEffect(() => {
    const controlador = new AbortController();
    let activo = true;

    setCargando(true);
    setError(null);

    listarMisReportes(
      { estado: filtro, page: pagina, limit: LIMITE_REPORTES },
      controlador.signal,
    ).then(
      (resultado) => {
        if (!activo) return;
        setListado(resultado);
        setCargando(false);
      },
      (fallo: unknown) => {
        if (!activo || esErrorAbortado(fallo)) return;
        setError(mensajeDeError(fallo, 'No se pudieron cargar los reportes.'));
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

  const mapaMateriales = useMemo(
    () =>
      new Map(
        (materiales ?? []).map((material) => [material.id, material.nombre]),
      ),
    [materiales],
  );
  const mapaBarrios = useMemo(
    () =>
      new Map((barrios ?? []).map((barrio) => [barrio.id, barrio.nombre])),
    [barrios],
  );

  const manejarCambioFiltro = (nuevoFiltro: EstadoReporte | undefined) => {
    setFiltro(nuevoFiltro);
    setPagina(1);
    setErrorCancelacion(null);
  };

  const confirmarCancelacion = async () => {
    if (reporteACancelar === null) return;
    const id = reporteACancelar.id;
    setCancelandoId(id);
    setErrorCancelacion(null);
    try {
      await cancelarReporte(id);
      setReporteACancelar(null);
      recargar();
    } catch (fallo) {
      setReporteACancelar(null);
      setErrorCancelacion(mensajeErrorCancelacion(fallo));
    } finally {
      setCancelandoId(null);
    }
  };

  const total = listado?.total ?? 0;
  const contador = `${formatearNumero(total, {
    maximumFractionDigits: 0,
  })} ${total === 1 ? 'reporte' : 'reportes'}`;
  const totalPaginas = listado
    ? Math.max(1, Math.ceil(listado.total / Math.max(1, listado.limit)))
    : 1;

  const accionCrearReporte = (
    <Link
      to="/reportes/nuevo"
      className={clasesBoton({
        variante: 'primario',
        tamano: 'md',
        className: 'w-full sm:w-auto',
      })}
    >
      Crear reporte
    </Link>
  );

  let contenido;
  if (cargando) {
    contenido = (
      <EstadoCarga
        forma="tarjeta"
        cantidad={4}
        etiqueta="Cargando reportes…"
      />
    );
  } else if (error !== null) {
    contenido = <EstadoError mensaje={error} alReintentar={recargar} />;
  } else if (listado === null || listado.items.length === 0) {
    contenido =
      filtro === undefined ? (
        <EstadoVacio
          titulo="Aún no tienes reportes"
          descripcion="Publica tu primer reporte y suma puntos por cada kilo."
          ilustracion={
            <img
              src={tomarFotoResiduos}
              alt="Tomando una foto de residuos con el celular"
              loading="lazy"
              decoding="async"
              className="w-full rounded-sm"
            />
          }
          accion={accionCrearReporte}
        />
      ) : (
        <EstadoVacio
          icono="filtro"
          titulo="No hay reportes con este estado"
          descripcion="Prueba con otro filtro o crea un nuevo reporte."
          accion={accionCrearReporte}
        />
      );
  } else {
    contenido = (
      <>
        <ul className="space-y-4" aria-live="polite">
          {listado.items.map((reporte) => (
            <li key={reporte.id}>
              <TarjetaReporte
                reporte={reporte}
                materialNombre={mapaMateriales.get(reporte.materialId)}
                barrioNombre={mapaBarrios.get(reporte.barrioId)}
                alCancelar={setReporteACancelar}
                cancelando={cancelandoId === reporte.id}
              />
            </li>
          ))}
        </ul>
        {totalPaginas > 1 ? (
          <Paginacion
            className="mt-6"
            pagina={pagina}
            totalPaginas={totalPaginas}
            alCambiar={setPagina}
            ariaLabel="Paginación de reportes"
          />
        ) : null}
      </>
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
              <h1 className="text-h1">Mis reportes</h1>
              {!cargando && error === null && listado !== null ? (
                <p
                  className="text-cuerpo-sm tabular-nums text-tinta-suave"
                  aria-live="polite"
                >
                  {contador}
                </p>
              ) : null}
            </div>

            {avisoExito !== null ? (
              <Aviso variante="exito" className="mt-4">
                {avisoExito}
              </Aviso>
            ) : null}

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <FiltroEstado
                valor={filtro}
                alCambiar={manejarCambioFiltro}
                className="w-full sm:max-w-xs"
              />
              <Link
                to="/reportes/nuevo"
                className={clasesBoton({
                  variante: 'primario',
                  tamano: 'md',
                  className: 'w-full sm:w-auto',
                })}
              >
                <Icono nombre="camara" tamano={20} />
                Nuevo reporte
              </Link>
            </div>

            {errorCancelacion !== null ? (
              <Aviso
                variante="error"
                className="mt-6"
                alReintentar={() => {
                  setErrorCancelacion(null);
                  recargar();
                }}
              >
                {errorCancelacion}
              </Aviso>
            ) : null}

            <div className="mt-6">{contenido}</div>
          </section>
        </MarcoPagina>
      </main>

      <Confirmacion
        abierto={reporteACancelar !== null}
        titulo="¿Cancelar este reporte?"
        mensaje="Esta acción no se puede deshacer."
        textoConfirmar="Cancelar reporte"
        textoCancelar="Volver"
        variante="peligro"
        textoCargando="Cancelando…"
        cargando={cancelandoId !== null}
        alConfirmar={() => {
          void confirmarCancelacion();
        }}
        alCerrar={() => {
          if (cancelandoId === null) setReporteACancelar(null);
        }}
      />
    </div>
  );
}
