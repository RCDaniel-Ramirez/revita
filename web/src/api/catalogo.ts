import { solicitarApi } from './clienteHttp';
import type { BarrioPublico, MaterialPublico } from './tipos';

/**
 * Catálogos públicos de solo lectura (RF01, RF08, RF19): barrios y materiales
 * activos. No requieren sesión.
 */

export async function listarBarrios(senal?: AbortSignal): Promise<BarrioPublico[]> {
  const { items } = await solicitarApi<{ items: BarrioPublico[] }>('/catalogo/barrios', {
    autenticada: false,
    senal,
  });
  return items;
}

export async function listarMateriales(senal?: AbortSignal): Promise<MaterialPublico[]> {
  const { items } = await solicitarApi<{ items: MaterialPublico[] }>(
    '/catalogo/materiales',
    { autenticada: false, senal },
  );
  return items;
}
