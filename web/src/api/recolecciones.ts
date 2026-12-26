import { solicitarApi } from './clienteHttp';
import type {
  DatosRegistrarRecoleccion,
  FiltrosPendientes,
  ListadoReportesPendientes,
  RecoleccionRegistrada,
} from './tipos';

/** Gestión de recolecciones (RF11, RF13, RF14). Solo rol GESTOR en backend. */

export async function listarReportesPendientes(
  filtros: FiltrosPendientes = {},
  senal?: AbortSignal,
): Promise<ListadoReportesPendientes> {
  return solicitarApi<ListadoReportesPendientes>('/recolecciones/pendientes', {
    parametros: {
      barrioId: filtros.barrioId,
      materialId: filtros.materialId,
      page: filtros.page,
      limit: filtros.limit,
    },
    senal,
  });
}

export async function registrarRecoleccion(
  datos: DatosRegistrarRecoleccion,
): Promise<RecoleccionRegistrada> {
  const { recoleccion } = await solicitarApi<{ recoleccion: RecoleccionRegistrada }>(
    '/recolecciones',
    {
      metodo: 'POST',
      cuerpo: datos,
    },
  );
  return recoleccion;
}
