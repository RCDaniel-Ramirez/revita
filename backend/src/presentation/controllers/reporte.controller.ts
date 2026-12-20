import { Request, Response } from 'express';
import { z } from 'zod';
import { IImageStorage } from '../../application/ports/IImageStorage';
import { CancelarReporteUseCase } from '../../application/use-cases/reportes/CancelarReporteUseCase';
import { CrearReporteUseCase } from '../../application/use-cases/reportes/CrearReporteUseCase';
import { ListarMisReportesUseCase } from '../../application/use-cases/reportes/ListarMisReportesUseCase';
import { DomainError } from '../../domain/errors/DomainError';
import {
  crearReporteSchema,
  idReporteParamSchema,
  listarReportesQuerySchema,
} from '../dtos/reporte.schemas';
import { actorIdOrThrow } from '../utils/request';

export interface ReporteControllerDeps {
  crearReporte: CrearReporteUseCase;
  listarMisReportes: ListarMisReportesUseCase;
  cancelarReporte: CancelarReporteUseCase;
  imageStorage: IImageStorage;
}

const parseOrThrow = <T>(schema: z.ZodType<T>, input: unknown): T => {
  const resultado = schema.safeParse(input);
  if (!resultado.success) {
    throw new DomainError(
      resultado.error.issues[0]?.message ?? 'Datos de entrada inválidos.',
      400,
    );
  }
  return resultado.data;
};

/**
 * En multipart, un campo opcional vacío llega como ''. Se elimina antes de validar
 * para que "sin descripción" o "sin GPS" no se conviertan en 0 o en texto vacío.
 */
const sinCamposVacios = (body: unknown): Record<string, unknown> => {
  if (typeof body !== 'object' || body === null) return {};
  return Object.fromEntries(
    Object.entries(body as Record<string, unknown>).filter(([, valor]) => valor !== ''),
  );
};

export const crearReporteController = (deps: ReporteControllerDeps) => ({
  crear: async (req: Request, res: Response): Promise<void> => {
    const archivo = req.file;
    if (!archivo) {
      throw new DomainError('La fotografía del material es obligatoria.', 400);
    }

    // Se valida todo el formulario y el actor ANTES de escribir la imagen:
    // un DTO inválido nunca deja archivos huérfanos en /uploads.
    const dto = parseOrThrow(crearReporteSchema, sinCamposVacios(req.body));
    const ciudadanoId = actorIdOrThrow(req);

    const fotoUrl = await deps.imageStorage.guardar(archivo.buffer);
    let reporte;
    try {
      reporte = await deps.crearReporte.execute({
        ciudadanoId,
        materialId: dto.materialId,
        descripcion: dto.descripcion,
        fotoUrl,
        latitud: dto.latitud,
        longitud: dto.longitud,
      });
    } catch (error) {
      // El caso de uso puede rechazar el reporte (material inactivo, usuario
      // desactivado...). Se compensa borrando la foto recién guardada.
      try {
        await deps.imageStorage.eliminar(fotoUrl);
      } catch (errorLimpieza) {
        console.error('No se pudo eliminar la fotografía huérfana:', errorLimpieza);
      }
      throw error;
    }

    res.status(201).json({ reporte });
  },

  listarMios: async (req: Request, res: Response): Promise<void> => {
    const query = parseOrThrow(listarReportesQuerySchema, req.query);
    const resultado = await deps.listarMisReportes.execute({
      ciudadanoId: actorIdOrThrow(req),
      estado: query.estado,
      page: query.page,
      limit: query.limit,
    });
    res.status(200).json(resultado);
  },

  cancelar: async (req: Request, res: Response): Promise<void> => {
    const { id } = parseOrThrow(idReporteParamSchema, req.params);
    const reporte = await deps.cancelarReporte.execute({
      reporteId: id,
      ciudadanoId: actorIdOrThrow(req),
    });
    res.status(200).json({ reporte });
  },
});

export type ReporteController = ReturnType<typeof crearReporteController>;
