import { useCallback, useEffect, useState } from 'react';
import {
  cambiarEstadoUsuario,
  cambiarRolUsuario,
  listarUsuarios,
} from '../../api/admin';
import { MENSAJE_RATE_LIMIT, esErrorApi, mensajeDeError } from '../../api/clienteHttp';
import type { ListadoUsuarios, Rol, UsuarioPublico } from '../../api/tipos';
import { useSesion } from '../../sesion/useSesion';
import { formatearFecha } from '../../utilidades/formato';
import { EncabezadoPublico } from '../../componentes/layout/EncabezadoPublico';
import { MarcoPagina } from '../../componentes/layout/MarcoPagina';
import { Aviso } from '../../componentes/ui/Aviso';
import { Boton } from '../../componentes/ui/Boton';
import { Confirmacion } from '../../componentes/ui/Confirmacion';
import { EstadoCarga } from '../../componentes/ui/EstadoCarga';
import { EstadoError } from '../../componentes/ui/EstadoError';
import { EstadoVacio } from '../../componentes/ui/EstadoVacio';
import { Paginacion } from '../../componentes/ui/Paginacion';
import { Selector } from '../../componentes/ui/Selector';

const LIMITE = 20;

const OPCIONES_ROL: Array<{ valor: Rol; etiqueta: string }> = [
  { valor: 'CIUDADANO', etiqueta: 'Ciudadano' },
  { valor: 'GESTOR', etiqueta: 'Gestor' },
  { valor: 'ADMIN', etiqueta: 'Administrador' },
];

function etiquetaRol(rol: Rol): string {
  return OPCIONES_ROL.find((o) => o.valor === rol)?.etiqueta ?? rol;
}

function esAbortado(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { name?: unknown }).name === 'AbortError';
}

function mensajeAccion(error: unknown): string {
  if (esErrorApi(error)) {
    if (error.estado === 429) return MENSAJE_RATE_LIMIT;
    if (error.estado === 409 || error.estado === 400 || error.estado === 403 || error.estado === 404) {
      return error.message;
    }
  }
  return mensajeDeError(error);
}

type AccionPendiente =
  | { tipo: 'rol'; usuario: UsuarioPublico; rol: Rol }
  | { tipo: 'estado'; usuario: UsuarioPublico; activo: boolean };

/** `/admin/usuarios` â€” GestiÃ³n de usuarios (RF05, RF06). Solo ADMIN. */
export function AdminUsuariosPagina() {
  const { usuario: yo } = useSesion();
  const [filtroRol, setFiltroRol] = useState<Rol | ''>('');
  const [filtroActivo, setFiltroActivo] = useState<'todos' | 'activos' | 'inactivos'>('todos');
  const [pagina, setPagina] = useState(1);
  const [intento, setIntento] = useState(0);

  const [listado, setListado] = useState<ListadoUsuarios | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [accion, setAccion] = useState<AccionPendiente | null>(null);
  const [rolSeleccionado, setRolSeleccionado] = useState<Rol>('CIUDADANO');
  const [ejecutando, setEjecutando] = useState(false);
  const [errorAccion, setErrorAccion] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  useEffect(() => {
    const controlador = new AbortController();
    let activo = true;
    setCargando(true);
    setError(null);
    listarUsuarios(
      {
        rol: filtroRol || undefined,
        activo: filtroActivo === 'todos' ? undefined : filtroActivo === 'activos',
        page: pagina,
        limit: LIMITE,
      },
      controlador.signal,
    ).then(
      (res) => {
        if (!activo) return;
        setListado(res);
        setCargando(false);
      },
      (fallo: unknown) => {
        if (!activo || esAbortado(fallo)) return;
        setError(mensajeDeError(fallo, 'No se pudieron cargar los usuarios.'));
        setCargando(false);
      },
    );
    return () => {
      activo = false;
      controlador.abort();
    };
  }, [filtroRol, filtroActivo, pagina, intento]);

  const recargar = useCallback(() => setIntento((v) => v + 1), []);

  const abrirCambioRol = (usuario: UsuarioPublico) => {
    setAccion({ tipo: 'rol', usuario, rol: usuario.rol });
    setRolSeleccionado(usuario.rol);
    setErrorAccion(null);
    setAviso(null);
  };

  const abrirCambioEstado = (usuario: UsuarioPublico) => {
    setAccion({ tipo: 'estado', usuario, activo: !usuario.activo });
    setErrorAccion(null);
    setAviso(null);
  };

  const cerrarAccion = () => {
    if (ejecutando) return;
    setAccion(null);
    setErrorAccion(null);
  };

  const confirmarAccion = async () => {
    if (!accion) return;
    setEjecutando(true);
    setErrorAccion(null);
    try {
      if (accion.tipo === 'rol') {
        await cambiarRolUsuario(accion.usuario.id, { rol: rolSeleccionado });
        setAviso(`Rol de ${accion.usuario.nombre} actualizado a ${etiquetaRol(rolSeleccionado)}.`);
      } else {
        await cambiarEstadoUsuario(accion.usuario.id, { activo: accion.activo });
        setAviso(
          accion.activo
            ? `Cuenta de ${accion.usuario.nombre} activada.`
            : `Cuenta de ${accion.usuario.nombre} desactivada.`,
        );
      }
      setAccion(null);
      recargar();
    } catch (fallo) {
      setErrorAccion(mensajeAccion(fallo));
    } finally {
      setEjecutando(false);
    }
  };

  const totalPaginas = listado ? Math.max(1, Math.ceil(listado.total / Math.max(1, listado.limit))) : 1;

  let contenido;
  if (cargando) {
    contenido = <EstadoCarga forma="fila" cantidad={5} etiqueta="Cargando usuariosâ€¦" />;
  } else if (error) {
    contenido = <EstadoError mensaje={error} alReintentar={recargar} />;
  } else if (!listado || listado.items.length === 0) {
    contenido = (
      <EstadoVacio
        icono="usuario"
        titulo="No hay usuarios"
        descripcion="No se encontraron usuarios con los filtros seleccionados."
      />
    );
  } else {
    contenido = (
      <>
        <ul className="space-y-3" aria-live="polite">
          {listado.items.map((u) => {
            const esYo = yo?.id === u.id;
            return (
              <li key={u.id} className="rounded-sm border border-borde bg-superficie p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="break-words text-cuerpo font-medium text-tinta">{u.nombre}</p>
                      <span className="rounded-sm border border-borde px-2 py-0.5 text-etiqueta uppercase text-tinta-suave">
                        {etiquetaRol(u.rol)}
                      </span>
                      <span
                        className={`rounded-sm px-2 py-0.5 text-etiqueta uppercase ${
                          u.activo ? 'bg-acento-suave text-acento-texto' : 'bg-superficie-receso text-tinta-suave'
                        }`}
                      >
                        {u.activo ? 'Activo' : 'Inactivo'}
                      </span>
                      {esYo ? <span className="text-etiqueta text-tinta-tenue">(tu cuenta)</span> : null}
                    </div>
                    <p className="mt-1 break-words text-cuerpo-sm text-tinta-suave">{u.correo}</p>
                    <p className="mt-1 text-cuerpo-sm text-tinta-tenue">
                      {u.telefono} Â· Registro: <span className="tabular-nums">{formatearFecha(u.fechaRegistro)}</span>
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    <Boton variante="secundario" tamano="sm" onClick={() => abrirCambioRol(u)} disabled={esYo}>
                      Cambiar rol
                    </Boton>
                    <Boton
                      variante={u.activo ? 'peligro' : 'secundario'}
                      tamano="sm"
                      onClick={() => abrirCambioEstado(u)}
                      disabled={esYo}
                    >
                      {u.activo ? 'Desactivar' : 'Activar'}
                    </Boton>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
        {totalPaginas > 1 ? (
          <Paginacion className="mt-6" pagina={pagina} totalPaginas={totalPaginas} alCambiar={setPagina} ariaLabel="PaginaciÃ³n de usuarios" />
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
            <p className="text-etiqueta uppercase text-tinta-tenue">AdministraciÃ³n</p>
            <h1 className="mt-2 text-h1">Usuarios</h1>
            <p className="mt-3 max-w-prose text-cuerpo text-tinta-suave">
              Administra roles y estado de las cuentas. Los cambios sensibles piden confirmaciÃ³n.
            </p>

            {aviso ? <Aviso variante="exito" className="mt-6">{aviso}</Aviso> : null}

            <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:max-w-2xl">
              <Selector
                etiqueta="Filtrar por rol"
                textoInicial="Todos los roles"
                opciones={OPCIONES_ROL.map((r) => ({ valor: r.valor, etiqueta: r.etiqueta }))}
                value={filtroRol}
                onChange={(e) => {
                  setFiltroRol(e.target.value as Rol | '');
                  setPagina(1);
                }}
              />
              <Selector
                etiqueta="Filtrar por estado"
                opciones={[
                  { valor: 'todos', etiqueta: 'Todos' },
                  { valor: 'activos', etiqueta: 'Activos' },
                  { valor: 'inactivos', etiqueta: 'Inactivos' },
                ]}
                value={filtroActivo}
                onChange={(e) => {
                  setFiltroActivo(e.target.value as 'todos' | 'activos' | 'inactivos');
                  setPagina(1);
                }}
              />
            </div>

            <div className="mt-6">{contenido}</div>
          </section>
        </MarcoPagina>
      </main>

      <Confirmacion
        abierto={accion !== null}
        titulo={accion?.tipo === 'rol' ? 'Cambiar rol' : accion?.activo ? 'Activar cuenta' : 'Desactivar cuenta'}
        mensaje={
          accion ? (
            <span>
              {accion.tipo === 'rol'
                ? `Selecciona el nuevo rol para ${accion.usuario.nombre}.`
                : accion.activo
                  ? `Â¿Activar la cuenta de ${accion.usuario.nombre}?`
                  : `Â¿Desactivar la cuenta de ${accion.usuario.nombre}? Se cerrarÃ¡n sus sesiones activas.`}
            </span>
          ) : ''
        }
        textoConfirmar={accion?.tipo === 'rol' ? 'Guardar rol' : accion?.activo ? 'Activar cuenta' : 'Desactivar cuenta'}
        textoCancelar="Cancelar"
        textoCargando="Guardandoâ€¦"
        cargando={ejecutando}
        variante={accion?.tipo === 'estado' && accion.activo === false ? 'peligro' : 'primario'}
        alConfirmar={() => {
          void confirmarAccion();
        }}
        alCerrar={cerrarAccion}
      >
        {accion?.tipo === 'rol' ? (
          <div className="space-y-3">
            <Selector
              etiqueta="Nuevo rol"
              opciones={OPCIONES_ROL.map((r) => ({ valor: r.valor, etiqueta: r.etiqueta }))}
              value={rolSeleccionado}
              onChange={(e) => setRolSeleccionado(e.target.value as Rol)}
            />
            {errorAccion ? <Aviso variante="error">{errorAccion}</Aviso> : null}
          </div>
        ) : errorAccion ? (
          <Aviso variante="error">{errorAccion}</Aviso>
        ) : null}
      </Confirmacion>
    </div>
  );
}

