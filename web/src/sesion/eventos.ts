/**
 * Bus de eventos de sesión para desacoplar la capa API del contexto de React.
 * `clienteHttp` y `refresco` no conocen React: emiten eventos que `SesionContexto`
 * escucha para limpiar el usuario en memoria.
 */

export type MotivoCierreSesion =
  | 'expirada'
  | 'revalidacion'
  | 'manual'
  | 'contrasenaCambiada';

export interface EventosSesion {
  cierreSesion: { motivo: MotivoCierreSesion };
}

export type NombreEventoSesion = keyof EventosSesion;

type Escucha = (detalle: unknown) => void;

const escuchasPorEvento = new Map<NombreEventoSesion, Set<Escucha>>();

/**
 * Último motivo de cierre emitido. `/login` lo consume al montarse para
 * mostrar el aviso aunque el cierre haya ocurrido en otra pantalla (p. ej.
 * expiración del refresh token o revalidación que redirige a `/login`).
 */
let motivoCierrePendiente: MotivoCierreSesion | null = null;

export function suscribirEventoSesion<K extends NombreEventoSesion>(
  evento: K,
  escucha: (detalle: EventosSesion[K]) => void,
): () => void {
  let conjunto = escuchasPorEvento.get(evento);
  if (!conjunto) {
    conjunto = new Set<Escucha>();
    escuchasPorEvento.set(evento, conjunto);
  }
  const comoEscucha = escucha as Escucha;
  conjunto.add(comoEscucha);
  return () => {
    conjunto.delete(comoEscucha);
  };
}

export function emitirEventoSesion<K extends NombreEventoSesion>(
  evento: K,
  detalle: EventosSesion[K],
): void {
  if (evento === 'cierreSesion') {
    motivoCierrePendiente = (detalle as EventosSesion['cierreSesion']).motivo;
  }
  const conjunto = escuchasPorEvento.get(evento);
  if (!conjunto) return;
  for (const escucha of [...conjunto]) {
    escucha(detalle);
  }
}

/** Devuelve y limpia el motivo del último cierre de sesión emitido. */
export function consumirMotivoCierreSesion(): MotivoCierreSesion | null {
  const motivo = motivoCierrePendiente;
  motivoCierrePendiente = null;
  return motivo;
}
