import {
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import {
  MENSAJE_RATE_LIMIT,
  esErrorApi,
  mensajeDeError,
} from '../../api/clienteHttp';
import { crearReporteSchema } from '../../api/esquemas';
import { crearReporte } from '../../api/reportes';
import type {
  DatosCrearReporte,
  MaterialPublico,
  ReportePublico,
} from '../../api/tipos';
import { useUbicacion } from '../../ganchos/useUbicacion';
import { useSesion } from '../../sesion/useSesion';
import { formatearNumero } from '../../utilidades/formato';
import { Aviso } from '../ui/Aviso';
import { Boton } from '../ui/Boton';
import { Campo, CampoArea } from '../ui/Campo';
import { Selector } from '../ui/Selector';
import { Icono } from '../ui/iconos';
import { FotoReporte } from './FotoReporte';

/** Reglas locales de la fotografía (web/DISENO.md §5.2 y §7.4). */
export const TAMANO_MAXIMO_FOTO = 5 * 1024 * 1024;
export const TIPOS_FOTO_PERMITIDOS: readonly string[] = [
  'image/jpeg',
  'image/png',
];

const ETIQUETA_DESCRIPCION_OTROS =
  "Describe qué material quieres entregar (requerido para 'Otros')";
const MENSAJE_DESCRIPCION_OTROS =
  "Describe qué material quieres entregar para 'Otros'.";
const MENSAJE_FOTO_FORMATO =
  'Formato no permitido. Solo se aceptan imágenes JPG o PNG.';
const MENSAJE_FOTO_TAMANO = 'La fotografía supera el tamaño máximo permitido.';

interface ErroresFormularioReporte {
  foto?: string;
  materialId?: string;
  descripcion?: string;
  direccion?: string;
  ubicacion?: string;
}

/** Compara el nombre de un material ignorando mayúsculas y tildes. */
export function esNombreMaterialOtros(nombre: string): boolean {
  const normalizado = nombre
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
  return normalizado === 'otros';
}

export interface PropsFormularioReporte {
  materiales: MaterialPublico[];
  alExito?: (reporte: ReportePublico) => void;
}

/** Traduce el error de `POST /reportes` (400/413/429) sin reescribir `{ error }`. */
function mensajeErrorBackend(error: unknown): string {
  if (!esErrorApi(error)) return mensajeDeError(error);
  if (error.estado === 413) return MENSAJE_FOTO_TAMANO;
  if (error.estado === 429) return MENSAJE_RATE_LIMIT;
  return error.message;
}

function validarFoto(archivo: File): string | undefined {
  if (!TIPOS_FOTO_PERMITIDOS.includes(archivo.type)) {
    return MENSAJE_FOTO_FORMATO;
  }
  if (archivo.size > TAMANO_MAXIMO_FOTO) return MENSAJE_FOTO_TAMANO;
  return undefined;
}

function formatearCoordenada(valor: number): string {
  return formatearNumero(valor, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 6,
  });
}

/**
 * Formulario de creación de reporte (web/DISENO.md §7.4, RF08-RF09).
 * - Foto opcional JPG/PNG ≤ 5 MB con vista previa 1:1; sin archivo el
 *   `FormData` se envía sin el campo `foto`.
 * - Material activo con sus puntos por kilo visibles. Si el material es
 *   "Otros", la descripción pasa a ser obligatoria y se destaca.
 * - Dirección manual siempre visible (prellenada desde el perfil) y GPS
 *   opcional: solo se solicita al pulsar "Agregar ubicación".
 * - El envío usa `FormData` a través de `crearReporte`.
 */
export function FormularioReporte({
  materiales,
  alExito,
}: PropsFormularioReporte) {
  const idFoto = useId();
  const inputFotoRef = useRef<HTMLInputElement | null>(null);
  const { usuario } = useSesion();

  const [archivoFoto, setArchivoFoto] = useState<File | null>(null);
  const [previsualizacion, setPrevisualizacion] = useState<string | null>(null);
  const [materialId, setMaterialId] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [direccion, setDireccion] = useState(() => usuario?.direccion ?? '');
  const [errores, setErrores] = useState<ErroresFormularioReporte>({});
  const [enviando, setEnviando] = useState(false);
  const [errorServidor, setErrorServidor] = useState<string | null>(null);
  const {
    obteniendo,
    error: errorUbicacion,
    latitud,
    longitud,
    obtenerUbicacion,
    limpiarUbicacion,
  } = useUbicacion();

  // Vista previa local con object URL y limpieza al cambiar o desmontar.
  useEffect(() => {
    if (archivoFoto === null) {
      setPrevisualizacion(null);
      return undefined;
    }
    if (
      typeof URL === 'undefined' ||
      typeof URL.createObjectURL !== 'function'
    ) {
      setPrevisualizacion(null);
      return undefined;
    }
    const url = URL.createObjectURL(archivoFoto);
    setPrevisualizacion(url);
    return () => {
      if (typeof URL.revokeObjectURL === 'function') {
        URL.revokeObjectURL(url);
      }
    };
  }, [archivoFoto]);

  const opcionesMaterial = materiales
    .filter((material) => material.activo)
    .map((material) => ({
      valor: String(material.id),
      etiqueta: `${material.nombre} — ${formatearNumero(material.puntosPorKilo, {
        maximumFractionDigits: 0,
      })} puntos/kg`,
    }));

  const materialSeleccionado = materiales.find(
    (material) => material.activo && String(material.id) === materialId,
  );
  const esOtros =
    materialSeleccionado !== undefined &&
    esNombreMaterialOtros(materialSeleccionado.nombre);

  const manejarCambioFoto = (evento: ChangeEvent<HTMLInputElement>) => {
    const archivo = evento.target.files?.[0] ?? null;
    if (archivo === null) {
      setArchivoFoto(null);
      setErrores((previos) => ({ ...previos, foto: undefined }));
      return;
    }

    const mensaje = validarFoto(archivo);
    if (mensaje !== undefined) {
      setArchivoFoto(null);
      setErrores((previos) => ({ ...previos, foto: mensaje }));
      evento.target.value = '';
      return;
    }

    setArchivoFoto(archivo);
    setErrores((previos) => ({ ...previos, foto: undefined }));
    setErrorServidor(null);
  };

  const quitarFoto = () => {
    setArchivoFoto(null);
    setErrores((previos) => ({ ...previos, foto: undefined }));
    if (inputFotoRef.current) inputFotoRef.current.value = '';
  };

  const manejarEnviar = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();

    const nuevosErrores: ErroresFormularioReporte = {};
    // La foto es opcional; si hay un archivo inválido descartado, se conserva
    // el mensaje para bloquear el envío hasta corregirlo.
    const errorFoto =
      errores.foto ??
      (archivoFoto !== null ? validarFoto(archivoFoto) : undefined);
    if (errorFoto !== undefined) nuevosErrores.foto = errorFoto;

    if (esOtros && descripcion.trim() === '') {
      nuevosErrores.descripcion = MENSAJE_DESCRIPCION_OTROS;
    }

    const resultado = crearReporteSchema.safeParse({
      materialId: materialId === '' ? 0 : Number(materialId),
      descripcion: descripcion.trim() === '' ? undefined : descripcion,
      direccion: direccion.trim() === '' ? undefined : direccion,
      latitud: latitud ?? undefined,
      longitud: longitud ?? undefined,
    });

    if (!resultado.success) {
      for (const issue of resultado.error.issues) {
        const campo = issue.path[0];
        if (campo === 'materialId' && nuevosErrores.materialId === undefined) {
          nuevosErrores.materialId = issue.message;
        } else if (
          campo === 'descripcion' &&
          nuevosErrores.descripcion === undefined
        ) {
          nuevosErrores.descripcion = issue.message;
        } else if (
          campo === 'direccion' &&
          nuevosErrores.direccion === undefined
        ) {
          nuevosErrores.direccion = issue.message;
        } else if (
          (campo === 'latitud' || campo === 'longitud') &&
          nuevosErrores.ubicacion === undefined
        ) {
          nuevosErrores.ubicacion = issue.message;
        }
      }
    }

    setErrores(nuevosErrores);
    setErrorServidor(null);

    if (!resultado.success || Object.keys(nuevosErrores).length > 0) {
      return;
    }

    const datos: DatosCrearReporte = {
      ...(archivoFoto !== null ? { foto: archivoFoto } : {}),
      materialId: resultado.data.materialId,
      descripcion: resultado.data.descripcion,
      direccion: resultado.data.direccion,
      latitud: resultado.data.latitud,
      longitud: resultado.data.longitud,
    };

    setEnviando(true);
    try {
      const reporte = await crearReporte(datos);
      alExito?.(reporte);
    } catch (error) {
      setErrorServidor(mensajeErrorBackend(error));
    } finally {
      setEnviando(false);
    }
  };

  const hayUbicacion = latitud !== null && longitud !== null;
  const idAyudaFoto = `${idFoto}-ayuda`;
  const idErrorFoto = `${idFoto}-error`;

  return (
    <form onSubmit={manejarEnviar} className="space-y-6" noValidate>
      <div>
        <label
          htmlFor={idFoto}
          className="mb-1.5 block text-cuerpo-sm font-semibold text-tinta"
        >
          Fotografía (opcional)
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <Boton
            type="button"
            variante="secundario"
            tamano="md"
            icono="subir"
            disabled={enviando}
            onClick={() => inputFotoRef.current?.click()}
          >
            {archivoFoto !== null ? 'Cambiar foto' : 'Seleccionar foto'}
          </Boton>
          <input
            ref={inputFotoRef}
            id={idFoto}
            type="file"
            accept="image/jpeg,image/png"
            onChange={manejarCambioFoto}
            disabled={enviando}
            className="sr-only"
            aria-invalid={errores.foto ? true : undefined}
            aria-describedby={
              errores.foto ? `${idAyudaFoto} ${idErrorFoto}` : idAyudaFoto
            }
          />
          <span id={idAyudaFoto} className="text-cuerpo-sm text-tinta-tenue">
            {archivoFoto !== null
              ? archivoFoto.name
              : 'JPG o PNG, máximo 5 MB. Puedes enviar sin foto.'}
          </span>
        </div>
        {errores.foto !== undefined ? (
          <p
            id={idErrorFoto}
            className="mt-1.5 flex items-start gap-1.5 text-cuerpo-sm text-error"
          >
            <Icono nombre="error" tamano={16} className="mt-0.5" />
            <span>{errores.foto}</span>
          </p>
        ) : null}

        {previsualizacion !== null ? (
          <div className="relative mt-4 w-full max-w-xs">
            <FotoReporte
              fotoUrl={previsualizacion}
              alt="Vista previa de la fotografía seleccionada"
            />
            <button
              type="button"
              onClick={quitarFoto}
              disabled={enviando}
              aria-label="Quitar foto"
              className="absolute right-2 top-2 inline-flex h-11 w-11 items-center justify-center rounded-sm border border-borde-control bg-superficie text-tinta transition-colors duration-corta hover:bg-superficie-receso focus-visible:outline-anillo disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Icono nombre="cerrar" tamano={20} />
            </button>
          </div>
        ) : null}
      </div>

      <Selector
        etiqueta="Material"
        textoInicial="Seleccione…"
        opciones={opcionesMaterial}
        value={materialId}
        onChange={(evento) => {
          setMaterialId(evento.target.value);
          setErrores((previos) => ({
            ...previos,
            materialId: undefined,
            descripcion: undefined,
          }));
          setErrorServidor(null);
        }}
        error={errores.materialId}
        disabled={enviando}
      />

      <div
        className={
          esOtros
            ? 'rounded-sm border border-acento bg-acento-suave p-3'
            : undefined
        }
      >
        <CampoArea
          etiqueta={
            esOtros ? ETIQUETA_DESCRIPCION_OTROS : 'Descripción (opcional)'
          }
          placeholder={esOtros ? ETIQUETA_DESCRIPCION_OTROS : undefined}
          value={descripcion}
          maxLength={500}
          onChange={(evento) => {
            setDescripcion(evento.target.value);
            setErrores((previos) => ({ ...previos, descripcion: undefined }));
            setErrorServidor(null);
          }}
          ayuda={
            esOtros
              ? "Obligatorio cuando eliges 'Otros'. Máximo 500 caracteres."
              : 'Máximo 500 caracteres.'
          }
          error={errores.descripcion}
          disabled={enviando}
          aria-required={esOtros ? true : undefined}
        />
        <p
          className="mt-1 text-right text-cuerpo-sm tabular-nums text-tinta-tenue"
          aria-live="polite"
        >
          {descripcion.length}/500
        </p>
      </div>

      <Campo
        etiqueta="Dirección"
        tipo="texto"
        autoComplete="street-address"
        placeholder="Ej. Calle 10 #5-20, Barrio Centro"
        value={direccion}
        maxLength={200}
        onChange={(evento) => {
          setDireccion(evento.target.value);
          setErrores((previos) => ({ ...previos, direccion: undefined }));
          setErrorServidor(null);
        }}
        ayuda="Siempre puedes escribirla o corregirla; el GPS es opcional."
        error={errores.direccion}
        disabled={enviando}
      />

      <div className="space-y-3">
        <p className="text-cuerpo-sm font-semibold text-tinta">
          Ubicación (opcional)
        </p>
        {hayUbicacion ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-borde bg-superficie p-3">
            <p className="flex items-center gap-2 text-cuerpo-sm tabular-nums text-tinta">
              <Icono nombre="ubicacion" tamano={20} />
              <span>
                {formatearCoordenada(latitud)}, {formatearCoordenada(longitud)}
              </span>
            </p>
            <Boton
              type="button"
              variante="secundario"
              tamano="sm"
              onClick={limpiarUbicacion}
              disabled={enviando}
            >
              Quitar ubicación
            </Boton>
          </div>
        ) : (
          <Boton
            type="button"
            variante="secundario"
            icono="ubicacion"
            onClick={obtenerUbicacion}
            cargando={obteniendo}
            textoCargando="Obteniendo…"
            disabled={enviando}
          >
            Agregar ubicación
          </Boton>
        )}
        {errorUbicacion !== null ? (
          <Aviso variante="alerta">{errorUbicacion}</Aviso>
        ) : null}
        {errores.ubicacion !== undefined ? (
          <p className="text-cuerpo-sm text-error">{errores.ubicacion}</p>
        ) : null}
      </div>

      {errorServidor !== null ? (
        <Aviso variante="error">{errorServidor}</Aviso>
      ) : null}

      <div className="flex justify-end">
        <Boton
          type="submit"
          cargando={enviando}
          textoCargando="Enviando…"
          className="w-full sm:w-auto"
        >
          Enviar reporte
        </Boton>
      </div>
    </form>
  );
}
