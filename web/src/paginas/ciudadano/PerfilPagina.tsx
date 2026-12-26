import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { actualizarPerfilSchema } from '../../api/esquemas';
import {
  MENSAJE_RATE_LIMIT,
  esErrorApi,
  mensajeDeError,
} from '../../api/clienteHttp';
import type { DatosActualizarPerfil, UsuarioPublico } from '../../api/tipos';
import { listarBarrios } from '../../api/catalogo';
import { useSolicitud } from '../../ganchos/useSolicitud';
import { Icono } from '../../componentes/ui/iconos';
import { Aviso } from '../../componentes/ui/Aviso';
import { Boton } from '../../componentes/ui/Boton';
import { Campo } from '../../componentes/ui/Campo';
import { Confirmacion } from '../../componentes/ui/Confirmacion';
import { Selector } from '../../componentes/ui/Selector';
import { useSesion } from '../../sesion/useSesion';
import { EncabezadoPublico } from '../../componentes/layout/EncabezadoPublico';

interface DatosPersonalesForm {
  nombre: string;
  telefono: string;
  barrioId: string;
}

interface DatosPasswordForm {
  actual: string;
  nueva: string;
  confirmar: string;
}

type ErroresDatosPersonales = Partial<
  Record<'nombre' | 'telefono' | 'barrioId' | 'formulario', string>
>;

type ErroresPassword = Partial<Record<'actual' | 'nueva' | 'formulario', string>>;

const MENSAJE_CAMBIO_CONTRASEÑA =
  'Al cambiar la contraseña, se cerrará la sesión en todos los dispositivos.';

/** Valida los datos personales y arma el payload para `PATCH /auth/me`. */
function validarDatosPersonales(
  valores: DatosPersonalesForm,
  usuario: UsuarioPublico,
): { datos?: DatosActualizarPerfil; errores: ErroresDatosPersonales } {
  const errores: ErroresDatosPersonales = {};
  const datos: DatosActualizarPerfil = {};

  const nombre = valores.nombre.trim();
  if (nombre !== usuario.nombre) datos.nombre = nombre;

  const telefono = valores.telefono.trim();
  if (telefono !== usuario.telefono) datos.telefono = telefono;

  const barrioActual = usuario.barrioId !== null ? String(usuario.barrioId) : '';
  if (valores.barrioId !== barrioActual && valores.barrioId !== '') {
    datos.barrioId = Number(valores.barrioId);
  }

  if (Object.keys(datos).length === 0) {
    errores.formulario = 'Debe indicar al menos un campo para actualizar el perfil.';
    return { datos: undefined, errores };
  }

  const resultado = actualizarPerfilSchema.safeParse(datos);
  if (!resultado.success) {
    for (const issue of resultado.error.issues) {
      const campo = issue.path[0];
      if (
        (campo === 'nombre' || campo === 'telefono' || campo === 'barrioId') &&
        errores[campo] === undefined
      ) {
        errores[campo] = issue.message;
      }
    }
  }
  return {
    datos: resultado.success && Object.keys(errores).length === 0 ? resultado.data : undefined,
    errores,
  };
}

/** Valida la pareja contraseña actual + nueva + confirmación local. */
function validarPassword(
  valores: DatosPasswordForm,
): {
  datos?: { passwordActual: string; passwordNueva: string };
  errores: ErroresPassword;
} {
  const errores: ErroresPassword = {};
  const actual = valores.actual;
  const nueva = valores.nueva;
  const confirmar = valores.confirmar;

  if (actual === '' && nueva === '') {
    errores.actual = 'La contraseña actual es obligatoria.';
    errores.nueva = 'Debe indicar la nueva contraseña.';
    return { datos: undefined, errores };
  }
  if (nueva !== '' && actual === '') {
    errores.actual = 'Debe indicar la contraseña actual para cambiarla.';
  }
  if (nueva === '') {
    errores.nueva = 'Debe indicar la nueva contraseña.';
  }
  if (nueva !== '' && nueva !== confirmar) {
    errores.nueva = 'La confirmación de la nueva contraseña no coincide.';
  }
  if (Object.keys(errores).length > 0) {
    return { datos: undefined, errores };
  }

  const resultado = actualizarPerfilSchema.safeParse({
    passwordActual: actual,
    passwordNueva: nueva,
  });
  if (!resultado.success) {
    for (const issue of resultado.error.issues) {
      const campo = issue.path[0];
      if (campo === 'passwordActual' && errores.actual === undefined) {
        errores.actual = issue.message;
      }
      if (campo === 'passwordNueva' && errores.nueva === undefined) {
        errores.nueva = issue.message;
      }
      if (campo === undefined && errores.formulario === undefined) {
        errores.formulario = issue.message;
      }
    }
    return { datos: undefined, errores };
  }
  return {
    datos: { passwordActual: actual, passwordNueva: nueva },
    errores,
  };
}

/** Traduce el error de `PATCH /auth/me` (`400`/`404`/`429`). */
function mensajeErrorBackend(error: unknown): string {
  if (!esErrorApi(error)) return mensajeDeError(error);
  if (error.estado === 404) return 'Usuario no encontrado.';
  if (error.estado === 429) return MENSAJE_RATE_LIMIT;
  return error.message;
}

/**
 * `/perfil` — Editar perfil propio (web/DISENO.md §7.7).
 * Datos de sesión no editables; edición de nombre, teléfono y barrio;
 * cambio de contraseña propio con confirmación (par actual + nueva +
 * confirmación local). Con cambio de contraseña la sesión se cierra (H-05)
 * y se redirige a `/login` con el aviso correspondiente.
 */
export function PerfilPagina() {
  const sesion = useSesion();
  const navigate = useNavigate();
  const {
    datos: barrios,
    cargando: cargandoBarrios,
    error: errorBarrios,
    recargar: recargarBarrios,
  } = useSolicitud(listarBarrios);

  const [valoresDatos, setValoresDatos] = useState<DatosPersonalesForm>({
    nombre: '',
    telefono: '',
    barrioId: '',
  });
  const [erroresDatos, setErroresDatos] = useState<ErroresDatosPersonales>({});
  const [enviandoDatos, setEnviandoDatos] = useState(false);
  const [errorDatos, setErrorDatos] = useState<string | null>(null);
  const [avisoExito, setAvisoExito] = useState<string | null>(null);

  const [valoresPassword, setValoresPassword] = useState<DatosPasswordForm>({
    actual: '',
    nueva: '',
    confirmar: '',
  });
  const [erroresPassword, setErroresPassword] = useState<ErroresPassword>({});
  const [enviandoPassword, setEnviandoPassword] = useState(false);
  const [errorPassword, setErrorPassword] = useState<string | null>(null);
  const [confirmacionAbierta, setConfirmacionAbierta] = useState(false);

  // Sincroniza el formulario con el usuario de la sesión.
  useEffect(() => {
    if (sesion.usuario !== null) {
      setValoresDatos({
        nombre: sesion.usuario.nombre,
        telefono: sesion.usuario.telefono,
        barrioId:
          sesion.usuario.barrioId !== null ? String(sesion.usuario.barrioId) : '',
      });
    }
  }, [sesion.usuario]);

  if (sesion.cargando || sesion.usuario === null) {
    return <></>;
  }
  const usuario = sesion.usuario;

  const manejarGuardarDatos = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    const validacion = validarDatosPersonales(valoresDatos, usuario);
    setErroresDatos(validacion.errores);
    setAvisoExito(null);
    setErrorDatos(null);
    if (!validacion.datos) return;
    setEnviandoDatos(true);
    try {
      const actualizado = await sesion.actualizarPerfil(validacion.datos);
      setValoresDatos({
        nombre: actualizado.nombre,
        telefono: actualizado.telefono,
        barrioId:
          actualizado.barrioId !== null ? String(actualizado.barrioId) : '',
      });
      setAvisoExito('Perfil actualizado.');
    } catch (error) {
      setErrorDatos(mensajeErrorBackend(error));
    } finally {
      setEnviandoDatos(false);
    }
  };

  const manejarSolicitarCambioPassword = (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    const validacion = validarPassword(valoresPassword);
    setErroresPassword(validacion.errores);
    setErrorPassword(null);
    if (!validacion.datos) return;
    setConfirmacionAbierta(true);
  };

  const confirmarCambioPassword = async () => {
    const validacion = validarPassword(valoresPassword);
    setErroresPassword(validacion.errores);
    if (!validacion.datos) {
      setConfirmacionAbierta(false);
      return;
    }
    setEnviandoPassword(true);
    setErrorPassword(null);
    try {
      await sesion.actualizarPerfil(validacion.datos);
      setConfirmacionAbierta(false);
      // H-05: el backend revoca los refresh tokens; se cierra la sesión local.
      sesion.cerrarSesionLocal();
      navigate('/login', { replace: true });
    } catch (error) {
      setConfirmacionAbierta(false);
      setErrorPassword(mensajeErrorBackend(error));
    } finally {
      setEnviandoPassword(false);
    }
  };

  const opcionesBarrio: Array<{ valor: string; etiqueta: string }> = (barrios ?? []).map(
    (barrio) => ({ valor: String(barrio.id), etiqueta: barrio.nombre }),
  );

  return (
    <div className="flex min-h-screen flex-col bg-fondo">
      <EncabezadoPublico />
      <main className="flex-1">
        <section className="mx-auto w-full max-w-md px-4 py-16 sm:px-6">
          <p className="text-etiqueta uppercase text-tinta-tenue">Cuenta</p>
          <h1 className="mt-2 text-h1">Mi perfil</h1>

          {/* Datos de sesión no editables. */}
          <dl className="mt-6 space-y-2 border-y border-borde py-4">
            <dt className="text-cuerpo-sm text-tinta-suave">Correo</dt>
            <dd className="flex items-center gap-2 text-cuerpo font-semibold text-tinta">
              <Icono nombre="usuario" tamano={16} />
              {usuario.correo}
            </dd>
            <dt className="text-cuerpo-sm text-tinta-suave">Rol</dt>
            <dd>
              <span className="inline-flex items-center rounded-sm border border-borde-control bg-superficie-receso px-2.5 py-1 text-etiqueta uppercase text-tinta-tenue">
                {usuario.rol}
              </span>
            </dd>
          </dl>

          <h2 className="mt-8 text-h2 text-tinta">Datos personales</h2>
          <form onSubmit={manejarGuardarDatos} className="mt-6 space-y-6" noValidate>
            <Campo
              etiqueta="Nombre"
              tipo="texto"
              autoComplete="name"
              value={valoresDatos.nombre}
              onChange={(evento) =>
                setValoresDatos({ ...valoresDatos, nombre: evento.target.value })
              }
              error={erroresDatos.nombre}
            />
            <Campo
              etiqueta="Teléfono"
              tipo="telefono"
              autoComplete="tel"
              value={valoresDatos.telefono}
              onChange={(evento) =>
                setValoresDatos({ ...valoresDatos, telefono: evento.target.value })
              }
              error={erroresDatos.telefono}
            />
            {errorBarrios !== null ? (
              <Aviso variante="error" alReintentar={recargarBarrios}>
                {errorBarrios}
              </Aviso>
            ) : cargandoBarrios ? (
              <p className="text-cuerpo-sm text-tinta-suave">Cargando barrios…</p>
            ) : (
              <Selector
                etiqueta="Barrio"
                opciones={opcionesBarrio}
                textoInicial="Seleccione…"
                value={valoresDatos.barrioId}
                onChange={(evento) =>
                  setValoresDatos({
                    ...valoresDatos,
                    barrioId: evento.target.value,
                  })
                }
                error={erroresDatos.barrioId}
              />
            )}

            {erroresDatos.formulario !== undefined ? (
              <p className="text-cuerpo-sm text-error">{erroresDatos.formulario}</p>
            ) : null}
            {errorDatos !== null ? (
              <Aviso variante="error">{errorDatos}</Aviso>
            ) : null}
            {avisoExito !== null ? (
              <Aviso variante="exito">{avisoExito}</Aviso>
            ) : null}

            <div className="flex justify-end">
              <Boton
                type="submit"
                cargando={enviandoDatos}
                textoCargando="Guardando…"
                className="w-full sm:w-auto"
              >
                Guardar cambios
              </Boton>
            </div>
          </form>

          <h2 className="mt-10 text-h2 text-tinta">Cambiar contraseña</h2>
          <form
            onSubmit={manejarSolicitarCambioPassword}
            className="mt-6 space-y-6"
            noValidate
          >
            <Campo
              etiqueta="Contraseña actual"
              tipo="contrasena"
              autoComplete="current-password"
              value={valoresPassword.actual}
              onChange={(evento) =>
                setValoresPassword({
                  ...valoresPassword,
                  actual: evento.target.value,
                })
              }
              error={erroresPassword.actual}
            />
            <Campo
              etiqueta="Nueva contraseña"
              tipo="contrasena"
              autoComplete="new-password"
              ayuda="Mínimo 8 caracteres, al menos una letra y un número."
              value={valoresPassword.nueva}
              onChange={(evento) =>
                setValoresPassword({
                  ...valoresPassword,
                  nueva: evento.target.value,
                })
              }
              error={erroresPassword.nueva}
            />
            <Campo
              etiqueta="Confirmar nueva contraseña"
              tipo="contrasena"
              autoComplete="new-password"
              value={valoresPassword.confirmar}
              onChange={(evento) =>
                setValoresPassword({
                  ...valoresPassword,
                  confirmar: evento.target.value,
                })
              }
            />

            <Aviso variante="alerta">{MENSAJE_CAMBIO_CONTRASEÑA}</Aviso>

            {erroresPassword.formulario !== undefined ? (
              <p className="text-cuerpo-sm text-error">
                {erroresPassword.formulario}
              </p>
            ) : null}
            {errorPassword !== null ? (
              <Aviso variante="error">{errorPassword}</Aviso>
            ) : null}

            <div className="flex justify-end">
              <Boton
                type="submit"
                variante="secundario"
                tamano="md"
                cargando={enviandoPassword}
                textoCargando="Cambiando…"
                className="w-full sm:w-auto"
              >
                Cambiar contraseña
              </Boton>
            </div>
          </form>

          <div className="my-8 border-t border-borde" />
          <Boton
            variante="peligro"
            tamano="md"
            icono="salir"
            onClick={() => {
              void sesion.cerrarSesion();
            }}
            className="w-full sm:w-auto"
          >
            Cerrar sesión
          </Boton>
        </section>
      </main>
      <Confirmacion
        abierto={confirmacionAbierta}
        titulo="¿Cambiar la contraseña?"
        mensaje={MENSAJE_CAMBIO_CONTRASEÑA}
        textoConfirmar="Cambiar contraseña"
        variante="peligro"
        cargando={enviandoPassword}
        textoCargando="Cambiando…"
        alConfirmar={() => {
          void confirmarCambioPassword();
        }}
        alCerrar={() => {
          if (!enviandoPassword) setConfirmacionAbierta(false);
        }}
      />
    </div>
  );
}
