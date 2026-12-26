import { solicitarApi } from './clienteHttp';
import type {
  DatosCrearReporte,
  FiltrosMisReportes,
  ListadoReportes,
  ReportePublico,
} from './tipos';

/** Reportes del ciudadano (RF08-RF10). */

export async function crearReporte(datos: DatosCrearReporte): Promise<ReportePublico> {
  const formulario = new FormData();
  // La fotografía es opcional: si no hay archivo, el campo `foto` no se envía.
  if (datos.foto !== undefined) {
    formulario.append('foto', datos.foto);
  }
  formulario.append('materialId', String(datos.materialId));

  const descripcion = datos.descripcion?.trim();
  if (descripcion !== undefined && descripcion !== '') {
    formulario.append('descripcion', descripcion);
  }
  const direccion = datos.direccion?.trim();
  if (direccion !== undefined && direccion !== '') {
    formulario.append('direccion', direccion);
  }
  // El GPS es opcional, pero la API exige el par completo (Zod + CHECK en BD).
  if (datos.latitud !== undefined && datos.longitud !== undefined) {
    formulario.append('latitud', String(datos.latitud));
    formulario.append('longitud', String(datos.longitud));
  }

  const { reporte } = await solicitarApi<{ reporte: ReportePublico }>('/reportes', {
    metodo: 'POST',
    formulario,
  });
  return reporte;
}

export async function listarMisReportes(
  filtros: FiltrosMisReportes = {},
  senal?: AbortSignal,
): Promise<ListadoReportes> {
  return solicitarApi<ListadoReportes>('/reportes/mios', {
    parametros: {
      estado: filtros.estado,
      page: filtros.page,
      limit: filtros.limit,
    },
    senal,
  });
}

export async function cancelarReporte(id: string): Promise<ReportePublico> {
  const { reporte } = await solicitarApi<{ reporte: ReportePublico }>(
    `/reportes/${encodeURIComponent(id)}/cancelar`,
    { metodo: 'PATCH' },
  );
  return reporte;
}
