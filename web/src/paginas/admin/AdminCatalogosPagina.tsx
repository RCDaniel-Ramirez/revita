import { useCallback, useEffect, useState } from 'react';
import {
  actualizarBarrio,
  actualizarMaterial,
  actualizarRecompensa,
  cambiarEstadoBarrio,
  cambiarEstadoMaterial,
  cambiarEstadoRecompensa,
  crearBarrio,
  crearMaterial,
  crearRecompensa,
  listarBarriosAdmin,
  listarMaterialesAdmin,
  listarRecompensasAdmin,
} from '../../api/admin';
import { MENSAJE_RATE_LIMIT, esErrorApi, mensajeDeError } from '../../api/clienteHttp';
import {
  actualizarBarrioSchema,
  actualizarMaterialSchema,
  actualizarRecompensaSchema,
  cambiarEstadoCatalogoSchema,
  cambiarEstadoRecompensaSchema,
  crearBarrioSchema,
  crearMaterialSchema,
  crearRecompensaSchema,
} from '../../api/esquemas';
import type { BarrioPublico, MaterialPublico, RecompensaPublica } from '../../api/tipos';
import { formatearPuntos } from '../../utilidades/formato';
import { EncabezadoPublico } from '../../componentes/layout/EncabezadoPublico';
import { MarcoPagina } from '../../componentes/layout/MarcoPagina';
import { Aviso } from '../../componentes/ui/Aviso';
import { Boton } from '../../componentes/ui/Boton';
import { Campo } from '../../componentes/ui/Campo';
import { Confirmacion } from '../../componentes/ui/Confirmacion';
import { EstadoCarga } from '../../componentes/ui/EstadoCarga';
import { EstadoError } from '../../componentes/ui/EstadoError';
import { EstadoVacio } from '../../componentes/ui/EstadoVacio';
import { Paginacion } from '../../componentes/ui/Paginacion';
import { Selector } from '../../componentes/ui/Selector';

type Tab = 'barrios' | 'materiales' | 'recompensas';
const LIMITE = 20;

function esAbortado(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { name?: unknown }).name === 'AbortError';
}
function mensajeAccion(error: unknown): string {
  if (esErrorApi(error)) {
    if (error.estado === 429) return MENSAJE_RATE_LIMIT;
    if ([400, 403, 404, 409].includes(error.estado)) return error.message;
  }
  return mensajeDeError(error);
}

function useListado<T>(cargar: (pagina: number, activo: boolean | undefined, senal: AbortSignal) => Promise<{ items: T[]; total: number; limit: number }>, tabActiva: boolean) {
  const [activo, setActivo] = useState<'todos' | 'activos' | 'inactivos'>('todos');
  const [pagina, setPagina] = useState(1);
  const [intento, setIntento] = useState(0);
  const [items, setItems] = useState<T[]>([]);
  const [total, setTotal] = useState(0);
  const [limit, setLimit] = useState(LIMITE);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!tabActiva) return;
    const controlador = new AbortController();
    let vivo = true;
    setCargando(true);
    setError(null);
    const filtroActivo = activo === 'todos' ? undefined : activo === 'activos';
    cargar(pagina, filtroActivo, controlador.signal).then(
      (res) => {
        if (!vivo) return;
        setItems(res.items);
        setTotal(res.total);
        setLimit(res.limit);
        setCargando(false);
      },
      (fallo: unknown) => {
        if (!vivo || esAbortado(fallo)) return;
        setError(mensajeDeError(fallo, 'No se pudo cargar el catÃ¡logo.'));
        setCargando(false);
      },
    );
    return () => {
      vivo = false;
      controlador.abort();
    };
  }, [cargar, pagina, activo, intento, tabActiva]);

  const recargar = useCallback(() => setIntento((v) => v + 1), []);
  const totalPaginas = Math.max(1, Math.ceil(total / Math.max(1, limit)));
  return { activo, setActivo, pagina, setPagina, items, cargando, error, recargar, totalPaginas };
}

function ChipEstado({ activo }: { activo: boolean }) {
  return (
    <span className={`rounded-sm px-2 py-0.5 text-etiqueta uppercase ${activo ? 'bg-acento-suave text-acento-texto' : 'bg-superficie-receso text-tinta-suave'}`}>
      {activo ? 'Activo' : 'Inactivo'}
    </span>
  );
}

/** `/admin/catalogos` â€” GestiÃ³n de barrios, materiales y recompensas (RF17, RF19). */
export function AdminCatalogosPagina() {
  const [tab, setTab] = useState<Tab>('barrios');
  const [aviso, setAviso] = useState<string | null>(null);

  return (
    <div className="flex min-h-screen flex-col bg-fondo">
      <EncabezadoPublico />
      <main className="flex-1">
        <MarcoPagina>
          <section className="mx-auto w-full max-w-contenedor py-12">
            <p className="text-etiqueta uppercase text-tinta-tenue">AdministraciÃ³n</p>
            <h1 className="mt-2 text-h1">CatÃ¡logos</h1>
            <p className="mt-3 max-w-prose text-cuerpo text-tinta-suave">
              Crea, edita y activa o desactiva barrios, materiales y recompensas.
            </p>

            {aviso ? <Aviso variante="exito" className="mt-6">{aviso}</Aviso> : null}

            <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="CatÃ¡logos">
              {([
                ['barrios', 'Barrios'],
                ['materiales', 'Materiales'],
                ['recompensas', 'Recompensas'],
              ] as const).map(([id, etiqueta]) => (
                <button
                  key={id}
                  role="tab"
                  aria-selected={tab === id}
                  type="button"
                  onClick={() => { setTab(id); setAviso(null); }}
                  className={`min-h-11 rounded-sm border px-4 text-sm font-medium transition-colors duration-corta focus-visible:outline-anillo ${
                    tab === id ? 'border-tinta bg-tinta text-fondo' : 'border-borde bg-superficie text-tinta hover:bg-superficie-receso'
                  }`}
                >
                  {etiqueta}
                </button>
              ))}
            </div>

            <div className="mt-6">
              {tab === 'barrios' ? <SeccionBarrios activa={tab === 'barrios'} onAviso={setAviso} /> : null}
              {tab === 'materiales' ? <SeccionMateriales activa={tab === 'materiales'} onAviso={setAviso} /> : null}
              {tab === 'recompensas' ? <SeccionRecompensas activa={tab === 'recompensas'} onAviso={setAviso} /> : null}
            </div>
          </section>
        </MarcoPagina>
      </main>
    </div>
  );
}

function FiltroEstado({ value, onChange }: { value: 'todos' | 'activos' | 'inactivos'; onChange: (v: 'todos' | 'activos' | 'inactivos') => void }) {
  return (
    <div className="max-w-xs">
      <Selector
        etiqueta="Filtrar por estado"
        opciones={[
          { valor: 'todos', etiqueta: 'Todos' },
          { valor: 'activos', etiqueta: 'Activos' },
          { valor: 'inactivos', etiqueta: 'Inactivos' },
        ]}
        value={value}
        onChange={(e) => onChange(e.target.value as 'todos' | 'activos' | 'inactivos')}
      />
    </div>
  );
}

function SeccionBarrios({ activa, onAviso }: { activa: boolean; onAviso: (m: string | null) => void }) {
  const cargar = useCallback((pagina: number, activo: boolean | undefined, senal: AbortSignal) => listarBarriosAdmin({ activo, page: pagina, limit: LIMITE }, senal), []);
  const l = useListado<BarrioPublico>(cargar, activa);
  const [nombre, setNombre] = useState('');
  const [editando, setEditando] = useState<BarrioPublico | null>(null);
  const [nombreEdit, setNombreEdit] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [errorForm, setErrorForm] = useState<string | null>(null);
  const [confirmarEstado, setConfirmarEstado] = useState<BarrioPublico | null>(null);

  const guardarNuevo = async () => {
    const p = crearBarrioSchema.safeParse({ nombre });
    if (!p.success) { setErrorForm(p.error.issues[0]?.message ?? 'Datos invÃ¡lidos.'); return; }
    setGuardando(true); setErrorForm(null); onAviso(null);
    try { await crearBarrio(p.data); setNombre(''); onAviso('Barrio creado.'); l.setPagina(1); l.recargar(); }
    catch (e) { setErrorForm(mensajeAccion(e)); } finally { setGuardando(false); }
  };
  const guardarEdicion = async () => {
    if (!editando) return;
    const p = actualizarBarrioSchema.safeParse({ nombre: nombreEdit });
    if (!p.success) { setErrorForm(p.error.issues[0]?.message ?? 'Datos invÃ¡lidos.'); return; }
    setGuardando(true); setErrorForm(null); onAviso(null);
    try { await actualizarBarrio(editando.id, p.data); setEditando(null); onAviso('Barrio actualizado.'); l.recargar(); }
    catch (e) { setErrorForm(mensajeAccion(e)); } finally { setGuardando(false); }
  };
  const confirmarCambioEstado = async () => {
    if (!confirmarEstado) return;
    setGuardando(true); setErrorForm(null);
    try {
      const nuevo = !confirmarEstado.activo;
      cambiarEstadoCatalogoSchema.parse({ activo: nuevo });
      await cambiarEstadoBarrio(confirmarEstado.id, { activo: nuevo });
      onAviso(nuevo ? 'Barrio activado.' : 'Barrio desactivado.');
      setConfirmarEstado(null); l.recargar();
    } catch (e) { setErrorForm(mensajeAccion(e)); } finally { setGuardando(false); }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-sm border border-borde bg-superficie p-4">
        <h2 className="text-h3 text-tinta">Nuevo barrio</h2>
        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1"><Campo etiqueta="Nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={100} /></div>
          <Boton variante="primario" onClick={() => void guardarNuevo()} cargando={guardando && !editando && !confirmarEstado}>Crear barrio</Boton>
        </div>
        {errorForm && !editando && !confirmarEstado ? <Aviso variante="error" className="mt-3">{errorForm}</Aviso> : null}
      </div>

      <FiltroEstado value={l.activo} onChange={(v) => { l.setActivo(v); l.setPagina(1); }} />

      {l.cargando ? <EstadoCarga forma="fila" cantidad={4} etiqueta="Cargando barriosâ€¦" /> : l.error ? <EstadoError mensaje={l.error} alReintentar={l.recargar} /> : l.items.length === 0 ? (
        <EstadoVacio icono="ubicacion" titulo="Sin barrios" descripcion="No hay barrios para el filtro seleccionado." />
      ) : (
        <>
          <ul className="space-y-2">
            {l.items.map((b) => (
              <li key={b.id} className="flex flex-col gap-3 rounded-sm border border-borde bg-superficie p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3"><p className="text-cuerpo text-tinta">{b.nombre}</p><ChipEstado activo={b.activo} /></div>
                <div className="flex gap-2">
                  <Boton variante="secundario" tamano="sm" onClick={() => { setEditando(b); setNombreEdit(b.nombre); setErrorForm(null); onAviso(null); }}>Editar</Boton>
                  <Boton variante={b.activo ? 'peligro' : 'secundario'} tamano="sm" onClick={() => { setConfirmarEstado(b); setErrorForm(null); onAviso(null); }}>{b.activo ? 'Desactivar' : 'Activar'}</Boton>
                </div>
              </li>
            ))}
          </ul>
          {l.totalPaginas > 1 ? <Paginacion className="mt-4" pagina={l.pagina} totalPaginas={l.totalPaginas} alCambiar={l.setPagina} ariaLabel="PaginaciÃ³n de barrios" /> : null}
        </>
      )}

      <Confirmacion abierto={editando !== null} titulo="Editar barrio" mensaje={editando ? `Actualiza el nombre de "${editando.nombre}".` : ''} textoConfirmar="Guardar cambios" textoCargando="Guardandoâ€¦" cargando={guardando && editando !== null} alConfirmar={() => void guardarEdicion()} alCerrar={() => { if (!guardando) { setEditando(null); setErrorForm(null); } }}>
        <div className="space-y-3">
          <Campo etiqueta="Nombre" value={nombreEdit} onChange={(e) => setNombreEdit(e.target.value)} maxLength={100} />
          {errorForm && editando ? <Aviso variante="error">{errorForm}</Aviso> : null}
        </div>
      </Confirmacion>
      <Confirmacion abierto={confirmarEstado !== null} titulo={confirmarEstado?.activo ? 'Desactivar barrio' : 'Activar barrio'} mensaje={confirmarEstado ? `Â¿${confirmarEstado.activo ? 'Desactivar' : 'Activar'} el barrio "${confirmarEstado.nombre}"?` : ''} textoConfirmar={confirmarEstado?.activo ? 'Desactivar' : 'Activar'} textoCargando="Guardandoâ€¦" cargando={guardando && confirmarEstado !== null} variante={confirmarEstado?.activo ? 'peligro' : 'primario'} alConfirmar={() => void confirmarCambioEstado()} alCerrar={() => { if (!guardando) { setConfirmarEstado(null); setErrorForm(null); } }}>
        {errorForm && confirmarEstado ? <Aviso variante="error">{errorForm}</Aviso> : null}
      </Confirmacion>
    </div>
  );
}
function SeccionMateriales({ activa, onAviso }: { activa: boolean; onAviso: (m: string | null) => void }) {
  const cargar = useCallback((pagina: number, activo: boolean | undefined, senal: AbortSignal) => listarMaterialesAdmin({ activo, page: pagina, limit: LIMITE }, senal), []);
  const l = useListado<MaterialPublico>(cargar, activa);
  const [nombre, setNombre] = useState('');
  const [puntos, setPuntos] = useState('');
  const [editando, setEditando] = useState<MaterialPublico | null>(null);
  const [nombreEdit, setNombreEdit] = useState('');
  const [puntosEdit, setPuntosEdit] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [errorForm, setErrorForm] = useState<string | null>(null);
  const [confirmarEstado, setConfirmarEstado] = useState<MaterialPublico | null>(null);

  const guardarNuevo = async () => {
    const p = crearMaterialSchema.safeParse({ nombre, puntosPorKilo: puntos });
    if (!p.success) { setErrorForm(p.error.issues[0]?.message ?? 'Datos invÃ¡lidos.'); return; }
    setGuardando(true); setErrorForm(null); onAviso(null);
    try { await crearMaterial(p.data); setNombre(''); setPuntos(''); onAviso('Material creado.'); l.setPagina(1); l.recargar(); }
    catch (e) { setErrorForm(mensajeAccion(e)); } finally { setGuardando(false); }
  };
  const guardarEdicion = async () => {
    if (!editando) return;
    const p = actualizarMaterialSchema.safeParse({ nombre: nombreEdit, puntosPorKilo: puntosEdit });
    if (!p.success) { setErrorForm(p.error.issues[0]?.message ?? 'Datos invÃ¡lidos.'); return; }
    setGuardando(true); setErrorForm(null); onAviso(null);
    try { await actualizarMaterial(editando.id, p.data); setEditando(null); onAviso('Material actualizado.'); l.recargar(); }
    catch (e) { setErrorForm(mensajeAccion(e)); } finally { setGuardando(false); }
  };
  const confirmarCambioEstado = async () => {
    if (!confirmarEstado) return;
    setGuardando(true); setErrorForm(null);
    try {
      const nuevo = !confirmarEstado.activo;
      cambiarEstadoCatalogoSchema.parse({ activo: nuevo });
      await cambiarEstadoMaterial(confirmarEstado.id, { activo: nuevo });
      onAviso(nuevo ? 'Material activado.' : 'Material desactivado.');
      setConfirmarEstado(null); l.recargar();
    } catch (e) { setErrorForm(mensajeAccion(e)); } finally { setGuardando(false); }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-sm border border-borde bg-superficie p-4">
        <h2 className="text-h3 text-tinta">Nuevo material</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_220px_auto] sm:items-end">
          <Campo etiqueta="Nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={80} />
          <Campo etiqueta="Puntos por kilo" tipo="numero" value={puntos} onChange={(e) => setPuntos(e.target.value)} min={1} step="1" />
          <Boton variante="primario" onClick={() => void guardarNuevo()} cargando={guardando && !editando && !confirmarEstado}>Crear material</Boton>
        </div>
        {errorForm && !editando && !confirmarEstado ? <Aviso variante="error" className="mt-3">{errorForm}</Aviso> : null}
      </div>

      <FiltroEstado value={l.activo} onChange={(v) => { l.setActivo(v); l.setPagina(1); }} />

      {l.cargando ? <EstadoCarga forma="fila" cantidad={4} etiqueta="Cargando materialesâ€¦" /> : l.error ? <EstadoError mensaje={l.error} alReintentar={l.recargar} /> : l.items.length === 0 ? (
        <EstadoVacio icono="reciclar" titulo="Sin materiales" descripcion="No hay materiales para el filtro seleccionado." />
      ) : (
        <>
          <ul className="space-y-2">
            {l.items.map((m) => (
              <li key={m.id} className="flex flex-col gap-3 rounded-sm border border-borde bg-superficie p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-3"><p className="text-cuerpo text-tinta">{m.nombre}</p><ChipEstado activo={m.activo} /></div>
                  <p className="mt-1 text-cuerpo-sm text-tinta-suave">Tasa: <span className="tabular-nums font-medium text-tinta">{formatearPuntos(m.puntosPorKilo)}</span> puntos/kg</p>
                </div>
                <div className="flex gap-2">
                  <Boton variante="secundario" tamano="sm" onClick={() => { setEditando(m); setNombreEdit(m.nombre); setPuntosEdit(String(m.puntosPorKilo)); setErrorForm(null); onAviso(null); }}>Editar</Boton>
                  <Boton variante={m.activo ? 'peligro' : 'secundario'} tamano="sm" onClick={() => { setConfirmarEstado(m); setErrorForm(null); onAviso(null); }}>{m.activo ? 'Desactivar' : 'Activar'}</Boton>
                </div>
              </li>
            ))}
          </ul>
          {l.totalPaginas > 1 ? <Paginacion className="mt-4" pagina={l.pagina} totalPaginas={l.totalPaginas} alCambiar={l.setPagina} ariaLabel="PaginaciÃ³n de materiales" /> : null}
        </>
      )}

      <Confirmacion abierto={editando !== null} titulo="Editar material" mensaje={editando ? `Actualiza los datos de "${editando.nombre}".` : ''} textoConfirmar="Guardar cambios" textoCargando="Guardandoâ€¦" cargando={guardando && editando !== null} alConfirmar={() => void guardarEdicion()} alCerrar={() => { if (!guardando) { setEditando(null); setErrorForm(null); } }}>
        <div className="space-y-3">
          <Campo etiqueta="Nombre" value={nombreEdit} onChange={(e) => setNombreEdit(e.target.value)} maxLength={80} />
          <Campo etiqueta="Puntos por kilo" tipo="numero" value={puntosEdit} onChange={(e) => setPuntosEdit(e.target.value)} min={1} step="1" />
          {errorForm && editando ? <Aviso variante="error">{errorForm}</Aviso> : null}
        </div>
      </Confirmacion>
      <Confirmacion abierto={confirmarEstado !== null} titulo={confirmarEstado?.activo ? 'Desactivar material' : 'Activar material'} mensaje={confirmarEstado ? `Â¿${confirmarEstado.activo ? 'Desactivar' : 'Activar'} el material "${confirmarEstado.nombre}"?` : ''} textoConfirmar={confirmarEstado?.activo ? 'Desactivar' : 'Activar'} textoCargando="Guardandoâ€¦" cargando={guardando && confirmarEstado !== null} variante={confirmarEstado?.activo ? 'peligro' : 'primario'} alConfirmar={() => void confirmarCambioEstado()} alCerrar={() => { if (!guardando) { setConfirmarEstado(null); setErrorForm(null); } }}>
        {errorForm && confirmarEstado ? <Aviso variante="error">{errorForm}</Aviso> : null}
      </Confirmacion>
    </div>
  );
}

function SeccionRecompensas({ activa, onAviso }: { activa: boolean; onAviso: (m: string | null) => void }) {
  const cargar = useCallback((pagina: number, activo: boolean | undefined, senal: AbortSignal) => listarRecompensasAdmin({ activo, page: pagina, limit: LIMITE }, senal), []);
  const l = useListado<RecompensaPublica>(cargar, activa);
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [costo, setCosto] = useState('');
  const [editando, setEditando] = useState<RecompensaPublica | null>(null);
  const [nombreEdit, setNombreEdit] = useState('');
  const [descripcionEdit, setDescripcionEdit] = useState('');
  const [costoEdit, setCostoEdit] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [errorForm, setErrorForm] = useState<string | null>(null);
  const [confirmarEstado, setConfirmarEstado] = useState<RecompensaPublica | null>(null);

  const guardarNuevo = async () => {
    const p = crearRecompensaSchema.safeParse({ nombre, descripcion: descripcion.trim() === '' ? null : descripcion, costoPuntos: costo });
    if (!p.success) { setErrorForm(p.error.issues[0]?.message ?? 'Datos invÃ¡lidos.'); return; }
    setGuardando(true); setErrorForm(null); onAviso(null);
    try { await crearRecompensa(p.data); setNombre(''); setDescripcion(''); setCosto(''); onAviso('Recompensa creada.'); l.setPagina(1); l.recargar(); }
    catch (e) { setErrorForm(mensajeAccion(e)); } finally { setGuardando(false); }
  };
  const guardarEdicion = async () => {
    if (!editando) return;
    const p = actualizarRecompensaSchema.safeParse({ nombre: nombreEdit, descripcion: descripcionEdit.trim() === '' ? null : descripcionEdit, costoPuntos: costoEdit });
    if (!p.success) { setErrorForm(p.error.issues[0]?.message ?? 'Datos invÃ¡lidos.'); return; }
    setGuardando(true); setErrorForm(null); onAviso(null);
    try { await actualizarRecompensa(editando.id, p.data); setEditando(null); onAviso('Recompensa actualizada.'); l.recargar(); }
    catch (e) { setErrorForm(mensajeAccion(e)); } finally { setGuardando(false); }
  };
  const confirmarCambioEstado = async () => {
    if (!confirmarEstado) return;
    setGuardando(true); setErrorForm(null);
    try {
      const nuevo = !confirmarEstado.activo;
      cambiarEstadoRecompensaSchema.parse({ activo: nuevo });
      await cambiarEstadoRecompensa(confirmarEstado.id, { activo: nuevo });
      onAviso(nuevo ? 'Recompensa activada.' : 'Recompensa desactivada.');
      setConfirmarEstado(null); l.recargar();
    } catch (e) { setErrorForm(mensajeAccion(e)); } finally { setGuardando(false); }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-sm border border-borde bg-superficie p-4">
        <h2 className="text-h3 text-tinta">Nueva recompensa</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Campo etiqueta="Nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={120} />
          <Campo etiqueta="Costo en puntos" tipo="numero" value={costo} onChange={(e) => setCosto(e.target.value)} min={1} step="1" />
          <div className="sm:col-span-2">
            <Campo etiqueta="DescripciÃ³n (opcional)" value={descripcion} onChange={(e) => setDescripcion(e.target.value)} maxLength={500} />
          </div>
        </div>
        <div className="mt-3"><Boton variante="primario" onClick={() => void guardarNuevo()} cargando={guardando && !editando && !confirmarEstado}>Crear recompensa</Boton></div>
        {errorForm && !editando && !confirmarEstado ? <Aviso variante="error" className="mt-3">{errorForm}</Aviso> : null}
      </div>

      <FiltroEstado value={l.activo} onChange={(v) => { l.setActivo(v); l.setPagina(1); }} />

      {l.cargando ? <EstadoCarga forma="fila" cantidad={4} etiqueta="Cargando recompensasâ€¦" /> : l.error ? <EstadoError mensaje={l.error} alReintentar={l.recargar} /> : l.items.length === 0 ? (
        <EstadoVacio icono="regalo" titulo="Sin recompensas" descripcion="No hay recompensas para el filtro seleccionado." />
      ) : (
        <>
          <ul className="space-y-2">
            {l.items.map((r) => (
              <li key={r.id} className="flex flex-col gap-3 rounded-sm border border-borde bg-superficie p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-3"><p className="text-cuerpo text-tinta">{r.nombre}</p><ChipEstado activo={r.activo} /></div>
                  <p className="mt-1 text-cuerpo-sm text-tinta-suave">{r.descripcion && r.descripcion.trim() !== '' ? r.descripcion : 'Sin descripciÃ³n.'}</p>
                  <p className="mt-1 text-cuerpo-sm text-tinta-suave">Costo: <span className="tabular-nums font-medium text-tinta">{formatearPuntos(r.costoPuntos)}</span> puntos</p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <Boton variante="secundario" tamano="sm" onClick={() => { setEditando(r); setNombreEdit(r.nombre); setDescripcionEdit(r.descripcion ?? ''); setCostoEdit(String(r.costoPuntos)); setErrorForm(null); onAviso(null); }}>Editar</Boton>
                  <Boton variante={r.activo ? 'peligro' : 'secundario'} tamano="sm" onClick={() => { setConfirmarEstado(r); setErrorForm(null); onAviso(null); }}>{r.activo ? 'Desactivar' : 'Activar'}</Boton>
                </div>
              </li>
            ))}
          </ul>
          {l.totalPaginas > 1 ? <Paginacion className="mt-4" pagina={l.pagina} totalPaginas={l.totalPaginas} alCambiar={l.setPagina} ariaLabel="PaginaciÃ³n de recompensas" /> : null}
        </>
      )}

      <Confirmacion abierto={editando !== null} titulo="Editar recompensa" mensaje={editando ? `Actualiza los datos de "${editando.nombre}".` : ''} textoConfirmar="Guardar cambios" textoCargando="Guardandoâ€¦" cargando={guardando && editando !== null} alConfirmar={() => void guardarEdicion()} alCerrar={() => { if (!guardando) { setEditando(null); setErrorForm(null); } }}>
        <div className="space-y-3">
          <Campo etiqueta="Nombre" value={nombreEdit} onChange={(e) => setNombreEdit(e.target.value)} maxLength={120} />
          <Campo etiqueta="Costo en puntos" tipo="numero" value={costoEdit} onChange={(e) => setCostoEdit(e.target.value)} min={1} step="1" />
          <Campo etiqueta="DescripciÃ³n (opcional)" value={descripcionEdit} onChange={(e) => setDescripcionEdit(e.target.value)} maxLength={500} />
          {errorForm && editando ? <Aviso variante="error">{errorForm}</Aviso> : null}
        </div>
      </Confirmacion>
      <Confirmacion abierto={confirmarEstado !== null} titulo={confirmarEstado?.activo ? 'Desactivar recompensa' : 'Activar recompensa'} mensaje={confirmarEstado ? `Â¿${confirmarEstado.activo ? 'Desactivar' : 'Activar'} la recompensa "${confirmarEstado.nombre}"?` : ''} textoConfirmar={confirmarEstado?.activo ? 'Desactivar' : 'Activar'} textoCargando="Guardandoâ€¦" cargando={guardando && confirmarEstado !== null} variante={confirmarEstado?.activo ? 'peligro' : 'primario'} alConfirmar={() => void confirmarCambioEstado()} alCerrar={() => { if (!guardando) { setConfirmarEstado(null); setErrorForm(null); } }}>
        {errorForm && confirmarEstado ? <Aviso variante="error">{errorForm}</Aviso> : null}
      </Confirmacion>
    </div>
  );
}

