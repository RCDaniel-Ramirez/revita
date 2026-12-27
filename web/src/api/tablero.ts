import { solicitarApi } from './clienteHttp';
import type { TableroPublico } from './tipos';

/** Tablero público de kilos reciclados por barrio (RF18), sin autenticación. */
export async function obtenerTableroPublico(senal?: AbortSignal): Promise<TableroPublico> {
  const { tablero } = await solicitarApi<{ tablero: TableroPublico }>(
    '/tablero/publico',
    { autenticada: false, senal },
  );
  return tablero;
}
