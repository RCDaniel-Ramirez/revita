import { forwardRef, useId, useState } from 'react';
import type {
  InputHTMLAttributes,
  ReactNode,
  TextareaHTMLAttributes,
} from 'react';
import { Icono } from './iconos';

/** Campos de formulario (web/DISENO.md §5.2). */

export type TipoCampo = 'texto' | 'correo' | 'telefono' | 'contrasena' | 'numero';

export interface PropsBaseCampo {
  etiqueta: string;
  ayuda?: ReactNode;
  error?: string;
  /** Oculta la etiqueta visualmente; sigue disponible para lectores de pantalla. */
  etiquetaOculta?: boolean;
  className?: string;
}

export interface PropsCampo
  extends PropsBaseCampo,
    Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'className' | 'id'> {
  id?: string;
  tipo?: TipoCampo;
}

export interface PropsCampoArea
  extends PropsBaseCampo,
    Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'className' | 'id'> {
  id?: string;
}

const TIPO_HTML: Record<Exclude<TipoCampo, 'contrasena'>, 'text' | 'email' | 'tel' | 'number'> = {
  texto: 'text',
  correo: 'email',
  telefono: 'tel',
  numero: 'number',
};

const MODO_TECLADO: Partial<Record<TipoCampo, 'email' | 'tel' | 'numeric'>> = {
  correo: 'email',
  telefono: 'tel',
  numero: 'numeric',
};

function clasesControl(tieneError: boolean): string {
  const borde = tieneError
    ? 'border-error bg-error-suave hover:border-error focus:border-error'
    : 'border-borde-control bg-superficie hover:border-tinta-suave focus:border-tinta';
  return `w-full min-h-11 rounded-sm border px-3 py-2 text-cuerpo text-tinta placeholder:text-tinta-tenue transition-colors duration-corta disabled:cursor-not-allowed disabled:bg-superficie-receso disabled:text-tinta-tenue read-only:bg-superficie-receso ${borde}`;
}

function clasesEtiqueta(oculta: boolean): string {
  return oculta
    ? 'sr-only'
    : 'mb-1.5 block text-cuerpo-sm font-semibold text-tinta';
}

function MensajeError({ id, mensaje }: { id: string; mensaje: string }) {
  return (
    <p id={id} className="mt-1.5 flex items-start gap-1.5 text-cuerpo-sm text-error">
      <Icono nombre="error" tamano={16} className="mt-0.5" />
      <span>{mensaje}</span>
    </p>
  );
}

function AyudaCampo({ id, ayuda }: { id: string; ayuda: ReactNode }) {
  return (
    <p id={id} className="mt-1.5 text-cuerpo-sm text-tinta-tenue">
      {ayuda}
    </p>
  );
}

function combinarDescrita(...ids: Array<string | undefined>): string | undefined {
  const unidas = ids.filter((valor): valor is string => Boolean(valor)).join(' ');
  return unidas === '' ? undefined : unidas;
}

/** Campo de texto, correo, teléfono, número o contraseña con botón "ojo". */
export const Campo = forwardRef<HTMLInputElement, PropsCampo>(function Campo(
  {
    etiqueta,
    ayuda,
    error,
    etiquetaOculta = false,
    className,
    tipo = 'texto',
    id,
    inputMode,
    'aria-describedby': ariaDescritaExterna,
    ...resto
  },
  ref,
) {
  const idGenerado = useId();
  const idControl = id ?? idGenerado;
  const [mostrarContrasena, setMostrarContrasena] = useState(false);

  const idAyuda = ayuda !== undefined && ayuda !== null && ayuda !== '' ? `${idControl}-ayuda` : undefined;
  const idError = error ? `${idControl}-error` : undefined;
  const descrita = combinarDescrita(ariaDescritaExterna, idAyuda, idError);

  const esContrasena = tipo === 'contrasena';
  const tipoHtml = esContrasena
    ? mostrarContrasena
      ? 'text'
      : 'password'
    : TIPO_HTML[tipo];

  const control = (
    <input
      {...resto}
      ref={ref}
      id={idControl}
      type={tipoHtml}
      inputMode={inputMode ?? MODO_TECLADO[tipo]}
      className={`${clasesControl(Boolean(error))}${esContrasena ? ' pr-12' : ''}`}
      aria-invalid={error ? true : undefined}
      aria-describedby={descrita}
    />
  );

  return (
    <div className={className}>
      <label htmlFor={idControl} className={clasesEtiqueta(etiquetaOculta)}>
        {etiqueta}
      </label>
      {esContrasena ? (
        <div className="relative">
          {control}
          <button
            type="button"
            onClick={() => setMostrarContrasena((valor) => !valor)}
            aria-label={mostrarContrasena ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            aria-pressed={mostrarContrasena}
            className="absolute right-0 top-0 inline-flex h-11 w-11 items-center justify-center rounded-sm text-tinta-suave transition-colors duration-corta hover:text-tinta focus-visible:outline-anillo"
          >
            <Icono nombre="ojo" tamano={20} />
          </button>
        </div>
      ) : (
        control
      )}
      {idAyuda && ayuda ? <AyudaCampo id={idAyuda} ayuda={ayuda} /> : null}
      {idError && error ? <MensajeError id={idError} mensaje={error} /> : null}
    </div>
  );
});

/** Área de texto (descripciones). Mínimo 112 px de alto. */
export const CampoArea = forwardRef<HTMLTextAreaElement, PropsCampoArea>(
  function CampoArea(
    {
      etiqueta,
      ayuda,
      error,
      etiquetaOculta = false,
      className,
      id,
      'aria-describedby': ariaDescritaExterna,
      ...resto
    },
    ref,
  ) {
    const idGenerado = useId();
    const idControl = id ?? idGenerado;
    const idAyuda =
      ayuda !== undefined && ayuda !== null && ayuda !== '' ? `${idControl}-ayuda` : undefined;
    const idError = error ? `${idControl}-error` : undefined;
    const descrita = combinarDescrita(ariaDescritaExterna, idAyuda, idError);

    return (
      <div className={className}>
        <label htmlFor={idControl} className={clasesEtiqueta(etiquetaOculta)}>
          {etiqueta}
        </label>
        <textarea
          {...resto}
          ref={ref}
          id={idControl}
          className={`${clasesControl(Boolean(error))} min-h-28`}
          aria-invalid={error ? true : undefined}
          aria-describedby={descrita}
        />
        {idAyuda && ayuda ? <AyudaCampo id={idAyuda} ayuda={ayuda} /> : null}
        {idError && error ? <MensajeError id={idError} mensaje={error} /> : null}
      </div>
    );
  },
);
