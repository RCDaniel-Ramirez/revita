import { useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { loginSchema } from '../../api/esquemas';
import { logoConLema } from '../../api/recursos';
import {
  MENSAJE_RATE_LIMIT,
  esErrorApi,
  mensajeDeError,
} from '../../api/clienteHttp';
import type { DatosLogin } from '../../api/tipos';
import { Boton, clasesBoton } from '../../componentes/ui/Boton';
import { Aviso } from '../../componentes/ui/Aviso';
import { Campo } from '../../componentes/ui/Campo';
import { EncabezadoPublico } from '../../componentes/layout/EncabezadoPublico';
import {
  obtenerDestinoPendiente,
  rutaInicioPorRol,
} from '../../sesion/RutaPublica';
import { PantallaCargandoSesion } from '../../sesion/RutaPrivada';
import {
  consumirMotivoCierreSesion,
  suscribirEventoSesion,
  type MotivoCierreSesion,
} from '../../sesion/eventos';
import { useSesion } from '../../sesion/useSesion';

interface ErroresLogin {
  correo?: string;
  password?: string;
}

const MENSAJES_CIERRE_FORZADO: Partial<Record<MotivoCierreSesion, string>> = {
  expirada: 'Tu sesión expiró. Inicia sesión para continuar.',
  revalidacion: 'Tu sesión ya no es válida. Inicia sesión para continuar.',
  contrasenaCambiada: 'Contraseña actualizada. Inicia sesión de nuevo.',
};

/** Traduce el error de la API a los mensajes del diseño (§7.1). */
function mensajeErrorBackend(error: unknown): string {
  if (!esErrorApi(error)) return mensajeDeError(error);
  if (error.estado === 401) return 'Credenciales inválidas.';
  if (error.estado === 403) {
    return 'La cuenta está desactivada. Contacte a un administrador.';
  }
  if (error.estado === 429) return MENSAJE_RATE_LIMIT;
  return error.message;
}

/** Valida con el esquema Zod del cliente (`loginSchema`). */
function validarLogin(
  valores: DatosLogin,
): { datos?: DatosLogin; errores: ErroresLogin } {
  const resultado = loginSchema.safeParse(valores);
  if (resultado.success) {
    return { datos: resultado.data, errores: {} };
  }
  const errores: ErroresLogin = {};
  for (const issue of resultado.error.issues) {
    const campo = issue.path[0];
    if ((campo === 'correo' || campo === 'password') && errores[campo] === undefined) {
      errores[campo] = issue.message;
    }
  }
  return { datos: undefined, errores };
}

/**
 * `/login` — Inicio de sesión (web/DISENO.md §7.1).
 * - Validación Zod en cliente y manejo de errores reales (401/403/429).
 * - Redirección al destino pendiente (`state.desde`) o a la ruta de
 *   inicio del rol; muestra aviso si la sesión cerró por forzado.
 */
export function LoginPagina() {
  const sesion = useSesion();
  const ubicacion = useLocation();
  const navigate = useNavigate();
  const [valores, setValores] = useState<DatosLogin>({
    correo: '',
    password: '',
  });
  const [errores, setErrores] = useState<ErroresLogin>({});
  const [enviando, setEnviando] = useState(false);
  const [errorServidor, setErrorServidor] = useState<string | null>(null);
  const [avisoCierre, setAvisoCierre] = useState<string | null>(null);

  // Aviso informativo cuando el cierre fue forzado (expirada, revalidación
  // o cambio de contraseña): se consume el motivo guardado al llegar desde
  // otra pantalla y se escuchan cierres ocurridos con `/login` montado.
  useEffect(() => {
    const pendiente = consumirMotivoCierreSesion();
    if (pendiente !== null) {
      const mensaje = MENSAJES_CIERRE_FORZADO[pendiente];
      if (mensaje !== undefined) setAvisoCierre(mensaje);
    }
    return suscribirEventoSesion('cierreSesion', (detalle) => {
      const mensaje = MENSAJES_CIERRE_FORZADO[detalle.motivo];
      if (mensaje !== undefined) setAvisoCierre(mensaje);
    });
  }, []);

  if (sesion.cargando) return <PantallaCargandoSesion />;
  if (sesion.usuario !== null) {
    const destino =
      obtenerDestinoPendiente(ubicacion.state) ??
      rutaInicioPorRol(sesion.usuario.rol);
    return <Navigate to={destino} replace />;
  }

  const manejarEnviar = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    const validacion = validarLogin(valores);
    setErrores(validacion.errores);
    if (!validacion.datos) return;
    setEnviando(true);
    setErrorServidor(null);
    try {
      const usuario = await sesion.iniciarSesion(validacion.datos);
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
            <p className="text-etiqueta uppercase text-tinta-tenue">Acceso</p>
            <h1 className="mt-2 text-h1">Ingresar</h1>
            {avisoCierre !== null ? (
              <Aviso variante="info" className="mt-6">
                {avisoCierre}
              </Aviso>
            ) : null}
            {errorServidor !== null ? (
              <Aviso variante="error" className="mt-6">
                {errorServidor}
              </Aviso>
            ) : null}
            <form onSubmit={manejarEnviar} className="mt-8 space-y-6" noValidate>
              <Campo
                etiqueta="Correo"
                tipo="correo"
                autoComplete="email"
                placeholder="tucorreo@ejemplo.com"
                value={valores.correo}
                onChange={(evento) =>
                  setValores({ ...valores, correo: evento.target.value })
                }
                error={errores.correo}
              />
              <Campo
                etiqueta="Contraseña"
                tipo="contrasena"
                autoComplete="current-password"
                value={valores.password}
                onChange={(evento) =>
                  setValores({ ...valores, password: evento.target.value })
                }
                error={errores.password}
              />
              <Boton
                type="submit"
                cargando={enviando}
                textoCargando="Ingresando…"
                className="w-full"
              >
                Ingresar
              </Boton>
            </form>
            <p className="mt-6 text-cuerpo-sm text-tinta-suave">
              ¿No tiene cuenta?{' '}
              <Link
                to="/registro"
                className={clasesBoton({
                  variante: 'fantasma',
                  tamano: 'sm',
                  className: 'inline-flex px-1',
                })}
              >
                Crear una cuenta
              </Link>
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
