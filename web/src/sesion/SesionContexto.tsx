import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  actualizarPerfilApi,
  cerrarSesionApi,
  iniciarSesionApi,
  obtenerPerfilApi,
  registrarCuenta as registrarCuentaApi,
} from '../api/auth';
import {
  CLAVE_REFRESH_TOKEN,
  guardarTokens,
  limpiarAccessToken,
  limpiarTokens,
  obtenerRefreshToken,
} from '../api/almacenTokens';
import { esErrorApi } from '../api/clienteHttp';
import type {
  DatosActualizarPerfil,
  DatosLogin,
  DatosRegistro,
  UsuarioPublico,
} from '../api/tipos';
import { emitirEventoSesion, suscribirEventoSesion } from './eventos';

/**
 * Estado de sesión del cliente web.
 *
 * - El access token vive solo en memoria; el refresh token en localStorage
 *   (`revita.sesion.refresh`) es la única fuente de verdad entre recargas.
 * - Al montar, si hay refresh token, se pide `GET /auth/me` (que renueva el
 *   access token de forma atómica si hace falta). La promesa de arranque se
 *   comparte a nivel de módulo para que el doble montaje de `StrictMode` no
 *   dispare dos bootstraps.
 * - Los eventos `cierreSesion` emitidos por `clienteHttp`/`refresco` limpian
 *   el usuario en memoria.
 */
export interface ValorSesion {
  usuario: UsuarioPublico | null;
  /** `true` mientras se intenta restaurar la sesión desde el refresh token. */
  cargando: boolean;
  iniciarSesion: (datos: DatosLogin) => Promise<UsuarioPublico>;
  registrarCuenta: (datos: DatosRegistro) => Promise<UsuarioPublico>;
  cerrarSesion: () => Promise<void>;
  /** Limpia la sesión local sin llamar a `POST /auth/logout`. */
  cerrarSesionLocal: () => void;
  actualizarPerfil: (datos: DatosActualizarPerfil) => Promise<UsuarioPublico>;
}

export const SesionContexto = createContext<ValorSesion | null>(null);

let promesaArranque: Promise<UsuarioPublico | null> | null = null;

async function arrancarSesion(): Promise<UsuarioPublico | null> {
  if (obtenerRefreshToken() === null) return null;
  try {
    return await obtenerPerfilApi();
  } catch (error) {
    // 404/403: cuenta desactivada o inactiva; 401: refresh inválido o expirado.
    // En esos casos la sesión guardada ya no sirve y se descarta.
    if (esErrorApi(error) && [401, 403, 404].includes(error.estado)) {
      limpiarTokens();
    }
    return null;
  }
}

function obtenerArranque(): Promise<UsuarioPublico | null> {
  if (promesaArranque === null) {
    promesaArranque = arrancarSesion().finally(() => {
      promesaArranque = null;
    });
  }
  return promesaArranque;
}

export function SesionProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<UsuarioPublico | null>(null);
  const [cargando, setCargando] = useState<boolean>(() => obtenerRefreshToken() !== null);

  // Restauración inicial (una vez por montaje real, compartida en StrictMode).
  useEffect(() => {
    let activo = true;
    if (obtenerRefreshToken() === null) {
      setUsuario(null);
      setCargando(false);
      return () => {
        activo = false;
      };
    }
    setCargando(true);
    void obtenerArranque().then((encontrado) => {
      if (!activo) return;
      setUsuario(encontrado);
      setCargando(false);
    });
    return () => {
      activo = false;
    };
  }, []);

  // Cierres de sesión emitidos por la capa API (refresh fallido, revalidación).
  useEffect(
    () =>
      suscribirEventoSesion('cierreSesion', () => {
        setUsuario(null);
      }),
    [],
  );

  // Consistencia entre pestañas: si otra pestaña cierra sesión o cambia la
  // contraseña, el refresh token desaparece de localStorage.
  useEffect(() => {
    const alCambiarAlmacenamiento = (evento: StorageEvent): void => {
      if (evento.key !== null && evento.key !== CLAVE_REFRESH_TOKEN) return;
      if (obtenerRefreshToken() === null) {
        limpiarAccessToken();
        setUsuario(null);
      }
    };
    window.addEventListener('storage', alCambiarAlmacenamiento);
    return () => window.removeEventListener('storage', alCambiarAlmacenamiento);
  }, []);

  const iniciarSesion = useCallback(async (datos: DatosLogin): Promise<UsuarioPublico> => {
    const respuesta = await iniciarSesionApi(datos);
    guardarTokens(respuesta.accessToken, respuesta.refreshToken);
    setUsuario(respuesta.usuario);
    return respuesta.usuario;
  }, []);

  const registrarCuenta = useCallback(
    async (datos: DatosRegistro): Promise<UsuarioPublico> => {
      await registrarCuentaApi(datos);
      // La API devuelve solo `{ usuario }` en el registro: el login es aparte.
      return iniciarSesion({
        correo: datos.correo.trim().toLowerCase(),
        password: datos.password,
      });
    },
    [iniciarSesion],
  );

  const cerrarSesionLocal = useCallback((): void => {
    limpiarTokens();
    setUsuario(null);
  }, []);

  const cerrarSesion = useCallback(async (): Promise<void> => {
    const refreshToken = obtenerRefreshToken();
    if (refreshToken !== null) {
      try {
        await cerrarSesionApi(refreshToken);
      } catch {
        // El logout remoto es best-effort: la sesión local se cierra igual.
      }
    }
    limpiarTokens();
    setUsuario(null);
  }, []);

  const actualizarPerfil = useCallback(
    async (datos: DatosActualizarPerfil): Promise<UsuarioPublico> => {
      const actualizado = await actualizarPerfilApi(datos);
      if (datos.passwordNueva !== undefined) {
        // H-05: el backend revoca los refresh tokens al cambiar la contraseña.
        limpiarTokens();
        setUsuario(null);
        // El aviso "Contraseña actualizada. Inicia sesión de nuevo."
        // lo muestra `/login` al escuchar este evento.
        emitirEventoSesion('cierreSesion', { motivo: 'contrasenaCambiada' });
      } else {
        setUsuario(actualizado);
      }
      return actualizado;
    },
    [],
  );

  const valor = useMemo<ValorSesion>(
    () => ({
      usuario,
      cargando,
      iniciarSesion,
      registrarCuenta,
      cerrarSesion,
      cerrarSesionLocal,
      actualizarPerfil,
    }),
    [
      usuario,
      cargando,
      iniciarSesion,
      registrarCuenta,
      cerrarSesion,
      cerrarSesionLocal,
      actualizarPerfil,
    ],
  );

  return <SesionContexto.Provider value={valor}>{children}</SesionContexto.Provider>;
}
