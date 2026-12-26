import { useCallback, useEffect, useState } from 'react';
import { listarBarrios, listarMateriales } from '../../api/catalogo';
import {
  MENSAJE_RATE_LIMIT,
  esErrorApi,
  mensajeDeError,
} from '../../api/clienteHttp';
import { listarReportesPendientes, registrarRecoleccion } from '../../api/recolecciones';
import { registrarRecoleccionSchema } from '../../api/esquemas';
import type {
  ListadoReportesPendientes,
  ReportePendiente,
} from '../../api/tipos';
import { useSolicitud } from '../../ganchos/useSolicitud';
import { formatearFecha, formatearPuntos } from '../../utilidades/formato';
import { EncabezadoPublico } from '../../componentes/layout/EncabezadoPublico';
import { MarcoPagina } from '../../componentes/layout/MarcoPagina';
import { FotoReporte } from '../../componentes/reportes/FotoReporte';
import { Aviso } from '../../componentes/ui/Aviso';
import { Boton } from '../../componentes/ui/Boton';
import { Campo } from '../../componentes/ui/Campo';
import { Confirmacion } from '../../componentes/ui/Confirmacion';
import { EstadoCarga } from '../../componentes/ui/EstadoCarga';
import { EstadoError } from '../../componentes/ui/EstadoError';
import { EstadoVacio } from '../../componentes/ui/EstadoVacio';
import { Icono } from '../../componentes/ui/iconos';
import { Paginacion } from '../../componentes/ui/Paginacion';
import { Selector } from '../../componentes/ui/Selector';

const LIMITE = 20;

function esErrorAbortado(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'name' in error &&
    (error as { name?: unknown }).name === 'AbortError'
  );
}

function mensajeErrorRegistro(error: unknown): string {
  if (!esErrorApi(error)) return mensajeDeError(error);
  if (error.estado === 429) return MENSAJE_RATE_LIMIT;
  if (error.estado === 409) {
    return error.message.trim() !== ''
      ? error.message
      : 'El reporte ya fue recogido o cancelado.';
  }
  return error.message;
}

function enlaceMapa(latitud: number, longitud: number): string {
  return `https://www.google.com/maps?q=${encodeURIComponent(`${latitud},${longitud}`)}`;
}

/**
 * `/recolecciones` — Gestión de reportes pendientes (RF11, RF13, RF14).
 * Solo GESTOR en backend; la ruta frontend permite GESTOR/ADMIN.
 */
export function RecoleccionesPagina() {
  const [barrioId, setBarrioId] = useState<number | undefined>(undefined);
  const [materialId, setMaterialId] = useState<number | undefined>(undefined);
  const [pagina, setPagina] = useState(1);
  const [intento, setIntento] = useState(0);
  const [listado, setListado] = useState<ListadoReportesPendientes | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [reporteSeleccionado, setReporteSeleccionado] = useState<ReportePendiente | null>(null);
  const [pesoKg, setPesoKg] = useState('');
  const [errorPeso, setErrorPeso] = useState<string | undefined>(undefined);
  const [registrando, setRegistrando] = useState(false);
  const [errorRegistro, setErrorRegistro] = useState<string | null>(null);
  const [avisoExito, setAvisoExito] = useState<string | null>(null);

  const { datos: barrios } = useSolicitud(listarBarrios);
  const { datos: materiales } = useSolicitud(listarMateriales);

  useEffect(() => {
    const controlador = new AbortController();
    let activo = true;
    setCargando(true);
    setError(null);

    listarReportesPendientes(
      { barrioId, materialId, page: pagina, limit: LIMITE },
      controlador.signal,
    ).then(
      (resultado) => {
        if (!activo) return;
        setListado(resultado);
        setCargando(false);
      },
      (fallo: unknown) => {
        if (!activo || esErrorAbortado(fallo)) return;
        setError(mensajeDeError(fallo, 'No se pudieron cargar los reportes pendientes.'));
        setCargando(false);
      },
    );

    return () => {
      activo = false;
      controlador.abort();
    };
  }, [barrioId, materialId, pagina, intento]);

  const recargar = useCallback(() => {
    setIntento((valor) => valor + 1);
  }, []);

  const abrirRegistro = (reporte: ReportePendiente) => {
    setReporteSeleccionado(reporte);
    setPesoKg('');
    setErrorPeso(undefined);
    setErrorRegistro(null);
    setAvisoExito(null);
  };

  const cerrarRegistro = () => {
    if (registrando) return;
    setReporteSeleccionado(null);
    setPesoKg('');
    setErrorPeso(undefined);
    setErrorRegistro(null);
  };

  const confirmarRegistro = async () => {
    if (reporteSeleccionado === null) return;
    const parseado = registrarRecoleccionSchema.safeParse({
      reporteId: reporteSeleccionado.id,
      pesoKg,
    });
    if (!parseado.success) {
      const issue = parseado.error.issues[0];
      setErrorPeso(issue?.message ?? 'El peso registrado debe ser un valor positivo válido.');
      return;
    }
    setErrorPeso(undefined);
    setErrorRegistro(null);
    setRegistrando(true);
    try {
      const recoleccion = await registrarRecoleccion(parseado.data);
      setReporteSeleccionado(null);
      setPesoKg('');
      setAvisoExito(
        `Recolección registrada. Se acreditaron ${formatearPuntos(recoleccion.puntosGenerados)} puntos al ciudadano.`,
      );
      recargar();
    } catch (fallo) {
      setErrorRegistro(mensajeErrorRegistro(fallo));
    } finally {
      setRegistrando(false);
    }
  };

  const opcionesBarrio = (barrios ?? []).map((b) => ({ valor: String(b.id), etiqueta: b.nombre }));
  const opcionesMaterial = (materiales ?? []).map((m) => ({ valor: String(m.id), etiqueta: m.nombre }));
  const totalPaginas = listado ? Math.max(1, Math.ceil(listado.total / Math.max(1, listado.limit))) : 1;

  let contenido;
  if (cargando) {
    contenido = <EstadoCarga forma="tarjeta" cantidad={4} etiqueta="Cargando reportes pendientes…" />;
  } else if (error !== null) {
    contenido = <EstadoError mensaje={error} alReintentar={recargar} />;
  } else if (listado === null || listado.items.length === 0) {
    contenido = (
      <EstadoVacio
        icono="bolsa"
        titulo="No hay reportes pendientes"
        descripcion="Cuando los ciudadanos registren reportes, aparecerán aquí para su recolección."
      />
    );
  } else {
    contenido = (
      <>
        <ul className="space-y-4" aria-live="polite">
          {listado.items.map((reporte) => (
            <li key={reporte.id}>
              <article className="rounded-sm border border-borde bg-superficie p-4">
                <div className="grid grid-cols-[96px_1fr] gap-4">
                  <FotoReporte
                    fotoUrl={reporte.fotoUrl}
                    alt={`Foto del reporte de ${reporte.materialNombre}`}
                    className="h-24 w-24 shrink-0"
                  />
                  <div className="min-w-0">
                    <h3 className="break-words text-h3 text-tinta">{reporte.materialNombre}</h3>
                    <p className="mt-1 flex items-center gap-1.5 text-cuerpo-sm text-tinta-suave">
                      <Icono nombre="ubicacion" tamano={16} />
                      <span className="break-words">{reporte.barrioNombre}</span>
                    </p>
                    <p className="mt-2 flex items-center gap-1.5 text-cuerpo-sm text-tinta-suave">
                      <Icono nombre="calendario" tamano={16} />
                      <span className="tabular-nums">{formatearFecha(reporte.fechaCreacion)}</span>
                    </p>
                    <p className="mt-2 break-words text-cuerpo-sm text-tinta-suave">
                      {reporte.descripcion && reporte.descripcion.trim() !== '' ? reporte.descripcion : 'Sin descripción.'}
                    </p>
                    {reporte.latitud !== null && reporte.longitud !== null ? (
                      <p className="mt-2 text-cuerpo-sm text-tinta-suave">
                        <a
                          href={enlaceMapa(reporte.latitud, reporte.longitud)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 underline underline-offset-4 hover:text-tinta focus-visible:outline-anillo"
                        >
                          <Icono nombre="ubicacion" tamano={16} />
                          Ver ubicación ({reporte.latitud.toFixed(5)}, {reporte.longitud.toFixed(5)})
                        </a>
                      </p>
                    ) : null}
                  </div>
                </div>
                <div className="mt-4 flex justify-end">
                  <Boton
                    variante="primario"
                    tamano="md"
                    icono="reciclar"
                    className="w-full sm:w-auto"
                    onClick={() => abrirRegistro(reporte)}
                  >
                    Registrar recolección
                  </Boton>
                </div>
              </article>
            </li>
          ))}
        </ul>
        {totalPaginas > 1 ? (
          <Paginacion
            className="mt-6"
            pagina={pagina}
            totalPaginas={totalPaginas}
            alCambiar={setPagina}
            ariaLabel="Paginación de reportes pendientes"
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
          <section className="mx-auto w-full max-w-contenedor py-12">
            <p className="text-etiqueta uppercase text-tinta-tenue">Gestor</p>
            <h1 className="mt-2 text-h1">Recolecciones</h1>
            <p className="mt-3 max-w-prose text-cuerpo text-tinta-suave">
              Revisa reportes pendientes y registra el peso recolectado para acreditar puntos al ciudadano.
            </p>

            {avisoExito !== null ? (
              <Aviso variante="exito" className="mt-6">
                {avisoExito}
              </Aviso>
            ) : null}

            <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:max-w-2xl">
              <Selector
                etiqueta="Filtrar por barrio"
                textoInicial="Todos los barrios"
                opciones={opcionesBarrio}
                value={barrioId === undefined ? '' : String(barrioId)}
                onChange={(e) => {
                  const v = e.target.value;
                  setBarrioId(v === '' ? undefined : Number(v));
                  setPagina(1);
                }}
              />
              <Selector
                etiqueta="Filtrar por material"
                textoInicial="Todos los materiales"
                opciones={opcionesMaterial}
                value={materialId === undefined ? '' : String(materialId)}
                onChange={(e) => {
                  const v = e.target.value;
                  setMaterialId(v === '' ? undefined : Number(v));
                  setPagina(1);
                }}
              />
            </div>

            <div className="mt-6">{contenido}</div>
          </section>
        </MarcoPagina>
      </main>

      <Confirmacion
        abierto={reporteSeleccionado !== null}
        titulo="Registrar recolección"
        mensaje={
          reporteSeleccionado ? (
            <span>
              Registra el peso recolectado para <strong>{reporteSeleccionado.materialNombre}</strong> en{' '}
              <strong>{reporteSeleccionado.barrioNombre}</strong>.
            </span>
          ) : (
            'Registra el peso recolectado.'
          )
        }
        textoConfirmar="Registrar recolección"
        textoCancelar="Cancelar"
        textoCargando="Registrando…"
        cargando={registrando}
        alConfirmar={() => {
          void confirmarRegistro();
        }}
        alCerrar={cerrarRegistro}
      >
        <div className="space-y-3">
          <Campo
            etiqueta="Peso (kg)"
            tipo="numero"
            value={pesoKg}
            onChange={(e) => {
              setPesoKg(e.target.value);
              setErrorPeso(undefined);
            }}
            placeholder="Ej. 2.50"
            min={0.01}
            step="0.01"
            error={errorPeso}
            ayuda="Máximo 10000 kg, hasta 2 decimales."
          />
          {errorRegistro !== null ? <Aviso variante="error">{errorRegistro}</Aviso> : null}
        </div>
      </Confirmacion>
    </div>
  );
}
