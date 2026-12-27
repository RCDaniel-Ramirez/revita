import { useCallback, useEffect, useState } from 'react';
import {
  MENSAJE_RATE_LIMIT,
  esErrorApi,
  mensajeDeError,
} from '../../api/clienteHttp';
import { canjearRecompensa, obtenerHistorialPuntos } from '../../api/puntos';
import { listarRecompensasActivas } from '../../api/recompensas';
import type { ListadoRecompensas, RecompensaPublica } from '../../api/tipos';
import { formatearPuntos } from '../../utilidades/formato';
import { EncabezadoPublico } from '../../componentes/layout/EncabezadoPublico';
import { MarcoPagina } from '../../componentes/layout/MarcoPagina';
import { DialogoCanje } from '../../componentes/puntos/DialogoCanje';
import { SaldoDestacado } from '../../componentes/puntos/SaldoDestacado';
import { TarjetaRecompensa } from '../../componentes/puntos/TarjetaRecompensa';
import { Aviso } from '../../componentes/ui/Aviso';
import { Boton } from '../../componentes/ui/Boton';
import { EstadoCarga } from '../../componentes/ui/EstadoCarga';
import { EstadoError } from '../../componentes/ui/EstadoError';
import { EstadoVacio } from '../../componentes/ui/EstadoVacio';
import { Paginacion } from '../../componentes/ui/Paginacion';

const LIMITE_RECOMPENSAS = 12;

function esErrorAbortado(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'name' in error &&
    (error as { name?: unknown }).name === 'AbortError'
  );
}

function mensajeErrorCanje(error: unknown): string {
  if (!esErrorApi(error)) return mensajeDeError(error);
  if (error.estado === 429) return MENSAJE_RATE_LIMIT;
  // 409/400/404: mostrar mensaje real del backend (contratos conocidos).
  if (error.estado === 409 || error.estado === 400 || error.estado === 404) {
    return error.message.trim() !== ''
      ? error.message
      : 'No se pudo completar el canje.';
  }
  return error.message;
}

/**
 * `/recompensas` — Catálogo y canje (web/DISENO.md §7.6, RF16).
 * Carga en paralelo recompensas activas y saldo real (GET /puntos).
 * Tras canje exitoso actualiza el saldo mostrado y muestra aviso con saldo restante.
 */
export function RecompensasPagina() {
  const [pagina, setPagina] = useState(1);
  const [intento, setIntento] = useState(0);
  const [recompensas, setRecompensas] = useState<ListadoRecompensas | null>(null);
  const [saldo, setSaldo] = useState<number | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [seleccionada, setSeleccionada] = useState<RecompensaPublica | null>(null);
  const [canjeando, setCanjeando] = useState(false);
  const [errorCanje, setErrorCanje] = useState<string | null>(null);
  const [avisoExito, setAvisoExito] = useState<string | null>(null);

  useEffect(() => {
    const controlador = new AbortController();
    let activo = true;
    setCargando(true);
    setError(null);

    Promise.all([
      listarRecompensasActivas({ page: pagina, limit: LIMITE_RECOMPENSAS }, controlador.signal),
      obtenerHistorialPuntos({ page: 1, limit: 1 }, controlador.signal),
    ]).then(
      ([listado, historial]) => {
        if (!activo) return;
        setRecompensas(listado);
        setSaldo(historial.saldoPuntos);
        setCargando(false);
      },
      (fallo: unknown) => {
        if (!activo || esErrorAbortado(fallo)) return;
        setError(mensajeDeError(fallo, 'No se pudieron cargar las recompensas.'));
        setCargando(false);
      },
    );

    return () => {
      activo = false;
      controlador.abort();
    };
  }, [pagina, intento]);

  const recargar = useCallback(() => {
    setIntento((valor) => valor + 1);
  }, []);

  const abrirCanje = (recompensa: RecompensaPublica) => {
    setErrorCanje(null);
    setAvisoExito(null);
    setSeleccionada(recompensa);
  };

  const cerrarCanje = () => {
    if (canjeando) return;
    setSeleccionada(null);
    setErrorCanje(null);
  };

  const confirmarCanje = async () => {
    if (seleccionada === null) return;
    setCanjeando(true);
    setErrorCanje(null);
    try {
      const resultado = await canjearRecompensa(seleccionada.id);
      setSaldo(resultado.saldoRestante);
      setSeleccionada(null);
      setAvisoExito(
        `Canje realizado. Saldo restante: ${formatearPuntos(resultado.saldoRestante)} puntos.`,
      );
    } catch (fallo) {
      // 409: mantener diálogo abierto (diseño §7.6). Otros errores también se muestran ahí.
      setErrorCanje(mensajeErrorCanje(fallo));
      // Si fue 409/400/404/429 dejamos el diálogo abierto para que el usuario lea y cierre.
      if (esErrorApi(fallo) && (fallo.estado === 400 || fallo.estado === 404)) {
        // El recurso cambió: refrescar al cerrar no es automático, pero dejamos aviso.
      }
    } finally {
      setCanjeando(false);
    }
  };

  const totalPaginas = recompensas
    ? Math.max(1, Math.ceil(recompensas.total / Math.max(1, recompensas.limit)))
    : 1;

  let contenido;
  if (cargando) {
    contenido = (
      <div className="space-y-6" aria-busy="true">
        <EstadoCarga forma="panel" etiqueta="Cargando saldo…" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 4 }, (_, indice) => (
            <div
              key={indice}
              className="animate-pulso-suave rounded-sm border border-borde bg-superficie p-5 motion-reduce:animate-none"
            >
              <div className="h-6 w-2/3 rounded-sm bg-borde" />
              <div className="mt-3 h-4 w-full rounded-sm bg-borde" />
              <div className="mt-2 h-4 w-4/5 rounded-sm bg-borde" />
              <div className="mt-5 h-5 w-24 rounded-sm bg-borde" />
              <div className="mt-3 h-4 w-28 rounded-sm bg-borde" />
              <div className="mt-5 h-11 w-full rounded-sm bg-borde" />
            </div>
          ))}
        </div>
        <span className="sr-only">Cargando recompensas…</span>
      </div>
    );
  } else if (error !== null) {
    contenido = <EstadoError mensaje={error} alReintentar={recargar} />;
  } else if (recompensas === null || recompensas.items.length === 0) {
    contenido = (
      <div className="space-y-6">
        {saldo !== null ? <SaldoDestacado saldo={saldo} /> : null}
        <EstadoVacio
          icono="regalo"
          titulo="No hay recompensas disponibles."
          descripcion="Vuelve pronto: se agregan nuevas recompensas."
          accion={
            <Boton variante="secundario" icono="reintentar" onClick={recargar}>
              Reintentar
            </Boton>
          }
        />
      </div>
    );
  } else {
    contenido = (
      <div className="space-y-6">
        {saldo !== null ? <SaldoDestacado saldo={saldo} /> : null}

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {recompensas.items.map((recompensa) => (
            <TarjetaRecompensa
              key={recompensa.id}
              recompensa={recompensa}
              saldoActual={saldo ?? 0}
              alCanjear={abrirCanje}
              canjeando={canjeando && seleccionada?.id === recompensa.id}
            />
          ))}
        </div>

        {totalPaginas > 1 ? (
          <Paginacion
            pagina={pagina}
            totalPaginas={totalPaginas}
            alCambiar={setPagina}
            ariaLabel="Paginación de recompensas"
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
          <section className="mx-auto w-full max-w-contenedor py-12">
            <p className="text-etiqueta uppercase text-tinta-tenue">Ciudadano</p>
            <h1 className="mt-2 text-h1">Recompensas</h1>
            <p className="mt-3 max-w-prose text-cuerpo text-tinta-suave">
              Canjea tus puntos por recompensas disponibles en tu comunidad.
            </p>

            {avisoExito !== null ? (
              <Aviso variante="exito" className="mt-6">
                {avisoExito}
              </Aviso>
            ) : null}

            <div className="mt-6">{contenido}</div>
          </section>
        </MarcoPagina>
      </main>

      <DialogoCanje
        abierto={seleccionada !== null}
        recompensa={seleccionada}
        saldoActual={saldo ?? 0}
        cargando={canjeando}
        error={
          errorCanje !== null ? <Aviso variante="error">{errorCanje}</Aviso> : undefined
        }
        alConfirmar={() => {
          void confirmarCanje();
        }}
        alCerrar={cerrarCanje}
      />
    </div>
  );
}
