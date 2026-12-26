import { solicitarApi } from './clienteHttp';
import type {
  FiltrosHistorialPuntos,
  HistorialPuntos,
  ResultadoCanje,
} from './tipos';

/** Puntos y canje del ciudadano (RF15, RF16). */

export async function obtenerHistorialPuntos(
  filtros: FiltrosHistorialPuntos = {},
  senal?: AbortSignal,
): Promise<HistorialPuntos> {
  return solicitarApi<HistorialPuntos>('/puntos', {
    parametros: {
      tipo: filtros.tipo,
      page: filtros.page,
      limit: filtros.limit,
    },
    senal,
  });
}

export async function canjearRecompensa(recompensaId: number): Promise<ResultadoCanje> {
  const { canje } = await solicitarApi<{ canje: ResultadoCanje }>('/puntos/canje', {
    metodo: 'POST',
    cuerpo: { recompensaId },
  });
  return canje;
}
