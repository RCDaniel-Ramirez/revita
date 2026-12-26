import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { registroSchema } from '../../api/esquemas';
import { logoConLema } from '../../api/recursos';
import {
  MENSAJE_RATE_LIMIT,
  esErrorApi,
  mensajeDeError,
} from '../../api/clienteHttp';
import type { BarrioPublico, DatosRegistro } from '../../api/tipos';
import { listarBarrios } from '../../api/catalogo';
import { useSolicitud } from '../../ganchos/useSolicitud';
import { Boton, clasesBoton } from '../../componentes/ui/Boton';
import { Aviso } from '../../componentes/ui/Aviso';
import { Campo } from '../../componentes/ui/Campo';
import { Selector } from '../../componentes/ui/Selector';
import {
  obtenerDestinoPendiente,
  rutaInicioPorRol,
} from '../../sesion/RutaPublica';
import { PantallaCargandoSesion } from '../../sesion/RutaPrivada';
import { useSesion } from '../../sesion/useSesion';
import { EncabezadoPublico } from '../../componentes/layout/EncabezadoPublico';

interface DatosRegistroForm {
  nombre: string;
  correo: string;
  telefono: string;
  password: string;
  confirmar: string;
  barrioId: string;
  ciudad: string;
  direccion: string;
  usarBarrioManual: boolean;
  barrioManual: string;
  aceptaDatos: boolean;
}

type ErroresRegistro = Partial<
  Record<
    | 'nombre'
    | 'correo'
    | 'telefono'
    | 'password'
    | 'barrioId'
    | 'ciudad'
    | 'direccion'
    | 'barrioManual'
    | 'aceptaDatos',
    string
  >
>;

/**
 * Valida el formulario con `registroSchema` más la confirmación local.
 * Cuando el ciudadano marca "Mi barrio no está en la lista", el nombre manual
 * se concatena con la calle/número en el campo opcional `direccion`.
 */
function validarRegistro(
  valores: DatosRegistroForm,
): { datos?: DatosRegistro; errores: ErroresRegistro } {
  const errores: ErroresRegistro = {};
  const ciudad = valores.ciudad.trim();
  const barrioManual = valores.barrioManual.trim();
  const direccionCalle = valores.direccion.trim();
  const direccion = [
    valores.usarBarrioManual ? barrioManual : '',
    direccionCalle,
  ]
    .filter((parte) => parte !== '')
    .join(', ');

  const resultado = registroSchema.safeParse({
    nombre: valores.nombre,
    correo: valores.correo,
    telefono: valores.telefono,
    password: valores.password,
    barrioId: valores.barrioId === '' ? 0 : Number(valores.barrioId),
    ...(ciudad === '' ? {} : { ciudad: valores.ciudad }),
    ...(direccion === '' ? {} : { direccion }),
    aceptaDatos: valores.aceptaDatos,
  });
  if (!resultado.success) {
    for (const issue of resultado.error.issues) {
      const campo = issue.path[0];
      if (
        (campo === 'nombre' ||
          campo === 'correo' ||
          campo === 'telefono' ||
          campo === 'password' ||
          campo === 'barrioId' ||
          campo === 'ciudad' ||
          campo === 'direccion' ||
          campo === 'aceptaDatos') &&
        errores[campo] === undefined
      ) {
        errores[campo] = issue.message;
      }
    }
  }
  if (valores.barrioId === '') {
    errores.barrioId = 'Debe seleccionar un barrio.';
  }
  if (valores.usarBarrioManual && barrioManual === '') {
    errores.barrioManual = 'Escribe el nombre de tu barrio.';
  }
  if (valores.password !== valores.confirmar) {
    errores.password = 'La confirmación de la contraseña no coincide.';
  }
  const sinErrores = Object.keys(errores).length === 0;
  return {
    datos: resultado.success && sinErrores ? resultado.data : undefined,
    errores,
  };
}

/** Traduce el error de registro (`400`/`409`/`429`). */
function mensajeErrorBackend(error: unknown): string {
  if (!esErrorApi(error)) return mensajeDeError(error);
  if (error.estado === 409) return 'El correo ya está registrado.';
  if (error.estado === 429) return MENSAJE_RATE_LIMIT;
  return error.message;
}

/**
 * `/registro` — Registro ciudadano (web/DISELO.md §7.2).
 * Carga los barrios activos, valida con Zod y registra + login automático
 * (la sesión cierra la cuenta creada y navega al destino pendiente o
 * `/reportes`).
 */
export function RegistroPagina() {
  const sesion = useSesion();
  const ubicacion = useLocation();
  const navigate = useNavigate();
  const { datos: barrios, cargando, error, recargar } = useSolicitud(listarBarrios);
  const [valores, setValores] = useState<DatosRegistroForm>({
    nombre: '',
    correo: '',
    telefono: '',
    password: '',
    confirmar: '',
    barrioId: '',
    ciudad: '',
    direccion: '',
    usarBarrioManual: false,
    barrioManual: '',
    aceptaDatos: false,
  });
  const [errores, setErrores] = useState<ErroresRegistro>({});
  const [enviando, setEnviando] = useState(false);
  const [errorServidor, setErrorServidor] = useState<string | null>(null);

  if (sesion.cargando) return <PantallaCargandoSesion />;
  if (sesion.usuario !== null) {
    const destino =
      obtenerDestinoPendiente(ubicacion.state) ??
      rutaInicioPorRol(sesion.usuario.rol);
    return <Navigate to={destino} replace />;
  }

  const opcionesBarrio: Array<{ valor: string; etiqueta: string }> = (barrios ?? []).map(
    (barrio: BarrioPublico) => ({ valor: String(barrio.id), etiqueta: barrio.nombre }),
  );

  const manejarEnviar = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    const validacion = validarRegistro(valores);
    setErrores(validacion.errores);
    if (!validacion.datos) return;
    setEnviando(true);
    setErrorServidor(null);
    try {
      const usuario = await sesion.registrarCuenta(validacion.datos);
      const destino =
        obtenerDestinoPendiente(ubicacion.state) ??
        rutaInicioPorRol(usuario.rol);
      navigate(destino, { replace: true });
    } catch (error) {
      setErrorServidor(mensajeErrorBackend(error));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-fondo">
      <EncabezadoPublico />
      <main className="flex-1">
        <section className="mx-auto w-full max-w-md px-4 py-12 sm:px-6 sm:py-16">
          <img
            src={logoConLema}
            alt="Reciclaje por Barrio — logo con lema"
            decoding="async"
            className="mx-auto mb-8 h-20 w-auto mix-blend-multiply sm:h-24"
          />

          <div className="rounded-sm border border-borde bg-superficie px-5 py-6 sm:px-8 sm:py-8">
            <p className="text-etiqueta uppercase text-tinta-tenue">Cuenta nueva</p>
            <h1 className="mt-2 text-h1">Crear cuenta</h1>
          {errorServidor !== null ? (
            <Aviso variante="error" className="mt-6">
              {errorServidor}
            </Aviso>
          ) : null}
          <form onSubmit={manejarEnviar} className="mt-8 space-y-6" noValidate>
            <Campo
              etiqueta="Nombre"
              tipo="texto"
              autoComplete="name"
              placeholder="Persona Reciclaje"
              value={valores.nombre}
              onChange={(evento) =>
                setValores({ ...valores, nombre: evento.target.value })
              }
              error={errores.nombre}
            />
            <Campo
              etiqueta="Correo"
              tipo="correo"
              autoComplete="email"
              value={valores.correo}
              onChange={(evento) =>
                setValores({ ...valores, correo: evento.target.value })
              }
              error={errores.correo}
            />
            <Campo
              etiqueta="Teléfono"
              tipo="telefono"
              autoComplete="tel"
              value={valores.telefono}
              onChange={(evento) =>
                setValores({ ...valores, telefono: evento.target.value })
              }
              error={errores.telefono}
            />
            <div className="space-y-2">
              <Campo
                etiqueta="Contraseña"
                tipo="contrasena"
                autoComplete="new-password"
                value={valores.password}
                onChange={(evento) =>
                  setValores({ ...valores, password: evento.target.value })
                }
                error={errores.password}
              />
              <div className="rounded-sm border border-borde bg-superficie-receso px-3 py-3">
                <p className="text-cuerpo-sm font-semibold text-tinta">
                  La contraseña debe tener:
                </p>
                <ul className="mt-2 space-y-1 text-cuerpo-sm text-tinta-suave">
                  <li className="flex items-start gap-2">
                    <span aria-hidden="true" className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-acento" />
                    <span>8 a 72 caracteres</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span aria-hidden="true" className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-acento" />
                    <span>Al menos una letra</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span aria-hidden="true" className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-acento" />
                    <span>Al menos un número</span>
                  </li>
                </ul>
              </div>
            </div>
            <Campo
              etiqueta="Confirmar contraseña"
              tipo="contrasena"
              autoComplete="new-password"
              value={valores.confirmar}
              onChange={(evento) =>
                setValores({ ...valores, confirmar: evento.target.value })
              }
            />
            <div className="space-y-4">
              <h2 className="text-h3 text-tinta">Ingresar dirección</h2>
              {error !== null ? (
                <>
                  <Aviso variante="error" alReintentar={recargar}>
                    {error}
                  </Aviso>
                  {errores.barrioId !== undefined ? (
                    <p className="text-cuerpo-sm text-error">{errores.barrioId}</p>
                  ) : null}
                </>
              ) : cargando ? (
                <p className="text-cuerpo-sm text-tinta-suave">Cargando barrios…</p>
              ) : barrios !== null && barrios.length === 0 ? (
                <>
                  <Aviso
                    variante="alerta"
                    accion={
                      <Boton
                        variante="secundario"
                        tamano="sm"
                        icono="reintentar"
                        onClick={recargar}
                      >
                        Reintentar
                      </Boton>
                    }
                  >
                    No hay barrios disponibles.
                  </Aviso>
                  {errores.barrioId !== undefined ? (
                    <p className="text-cuerpo-sm text-error">{errores.barrioId}</p>
                  ) : null}
                </>
              ) : (
                <Selector
                  etiqueta="Barrio"
                  ayuda="Se usa para las estadísticas del barrio."
                  opciones={opcionesBarrio}
                  textoInicial="Seleccione…"
                  value={valores.barrioId}
                  onChange={(evento) => {
                    setValores({ ...valores, barrioId: evento.target.value });
                    setErrores({ ...errores, barrioId: undefined });
                  }}
                  error={errores.barrioId}
                />
              )}

              <div className="flex min-h-11 items-center gap-3">
                <input
                  id="usarBarrioManual"
                  type="checkbox"
                  checked={valores.usarBarrioManual}
                  onChange={(evento) => {
                    setValores({
                      ...valores,
                      usarBarrioManual: evento.target.checked,
                    });
                    setErrores({ ...errores, barrioManual: undefined });
                  }}
                  className="h-5 w-5 shrink-0 accent-acento-fuerte"
                />
                <label
                  htmlFor="usarBarrioManual"
                  className="cursor-pointer text-cuerpo-sm text-tinta"
                >
                  Mi barrio no está en la lista
                </label>
              </div>

              {valores.usarBarrioManual ? (
                <Campo
                  etiqueta="Nombre de tu barrio"
                  tipo="texto"
                  autoComplete="address-level3"
                  placeholder="Ej. Barrio La Colina"
                  value={valores.barrioManual}
                  maxLength={100}
                  onChange={(evento) => {
                    setValores({ ...valores, barrioManual: evento.target.value });
                    setErrores({ ...errores, barrioManual: undefined });
                  }}
                  ayuda="Lo guardaremos en tu dirección junto con la calle y el número."
                  error={errores.barrioManual}
                />
              ) : null}

              <Campo
                etiqueta="Ciudad"
                tipo="texto"
                autoComplete="address-level2"
                placeholder="Ej. Bogotá"
                value={valores.ciudad}
                maxLength={120}
                onChange={(evento) => {
                  setValores({ ...valores, ciudad: evento.target.value });
                  setErrores({ ...errores, ciudad: undefined });
                }}
                error={errores.ciudad}
              />

              <Campo
                etiqueta="Dirección (calle y número)"
                tipo="texto"
                autoComplete="street-address"
                placeholder="Ej. Calle 10 #5-20"
                value={valores.direccion}
                maxLength={200}
                onChange={(evento) => {
                  setValores({ ...valores, direccion: evento.target.value });
                  setErrores({ ...errores, direccion: undefined });
                }}
                error={errores.direccion}
              />
            </div>
            <div className="flex min-h-11 items-center gap-3">
              <input
                id="aceptaDatos"
                type="checkbox"
                checked={valores.aceptaDatos}
                onChange={(evento) =>
                  setValores({ ...valores, aceptaDatos: evento.target.checked })
                }
                className="h-5 w-5 shrink-0 accent-acento-fuerte"
              />
              <label
                htmlFor="aceptaDatos"
                className="cursor-pointer text-cuerpo-sm text-tinta"
              >
                Acepto el tratamiento de datos personales conforme a la Ley
                1581.
              </label>
            </div>
            {errores.aceptaDatos !== undefined ? (
              <p className="text-cuerpo-sm text-error">{errores.aceptaDatos}</p>
            ) : null}
            <Boton
              type="submit"
              cargando={enviando}
              textoCargando="Registrando…"
              className="w-full"
            >
              Registrarse
            </Boton>
          </form>
          <p className="mt-6 text-cuerpo-sm text-tinta-suave">
            <Link
              to="/login"
              className={clasesBoton({
                variante: 'fantasma',
                tamano: 'sm',
                className: 'inline-flex px-1',
              })}
            >
              Ya tengo cuenta
            </Link>
          </p>
          </div>
        </section>
      </main>
    </div>
  );
}
