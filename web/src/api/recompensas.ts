import { solicitarApi } from './clienteHttp';
import type { FiltrosRecompensas, ListadoRecompensas } from './tipos';

/**
 * Catálogo de recompensas activas (RF16). Requiere sesión (cualquier rol),
 * pero el canje solo está disponible para CIUDADANO en `/puntos/canje`.
 */
export async function listarRecompensasActivas(
  filtros: FiltrosRecompensas = {},
  senal?: AbortSignal,
): Promise<ListadoRecompensas> {
  return solicitarApi<ListadoRecompensas>('/recompensas', {
    parametros: {
      page: filtros.page,
      limit: filtros.limit,
    },
    senal,
  });
}
