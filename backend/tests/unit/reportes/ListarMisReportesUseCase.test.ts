import { describe, expect, it, vi } from 'vitest';
import { IReporteRepository } from '../../../src/application/ports/IReporteRepository';
import { ListarMisReportesUseCase } from '../../../src/application/use-cases/reportes/ListarMisReportesUseCase';
import { Reporte } from '../../../src/domain/entities/Reporte';

const CIUDADANO_ID = '66666666-6666-4666-8666-666666666666';

const crearReporte = (id: string): Reporte =>
  Reporte.rehidratar({
    id,
    ciudadanoId: CIUDADANO_ID,
    materialId: 1,
    barrioId: 3,
    descripcion: null,
    fotoUrl: `/uploads/${id}.jpg`,
    latitud: null,
    longitud: null,
    estado: 'PENDIENTE',
    fechaCreacion: new Date('2026-02-01T00:00:00Z'),
  });

const crearDependencias = (items: Reporte[] = []) => {
  const reporteRepo: IReporteRepository = {
    crear: vi.fn(),
    buscarPorId: vi.fn(async () => null),
    listarPorCiudadano: vi.fn(async () => ({ items, total: items.length })),
    listarPendientes: vi.fn(async () => ({ items: [], total: 0 })),
    cancelar: vi.fn(async () => null),
  };
  return { reporteRepo, useCase: new ListarMisReportesUseCase(reporteRepo) };
};

describe('ListarMisReportesUseCase (RF10)', () => {
  it('devuelve solo los reportes del ciudadano con su paginación', async () => {
    const { reporteRepo, useCase } = crearDependencias([crearReporte('a')]);

    const resultado = await useCase.execute({
      ciudadanoId: CIUDADANO_ID,
      page: 1,
      limit: 10,
    });

    expect(resultado.items).toHaveLength(1);
    expect(resultado.total).toBe(1);
    expect(reporteRepo.listarPorCiudadano).toHaveBeenCalledWith(
      CIUDADANO_ID,
      { estado: undefined },
      { page: 1, limit: 10 },
    );
  });

  it('filtra por estado cuando se indica', async () => {
    const { reporteRepo, useCase } = crearDependencias();

    await useCase.execute({ ciudadanoId: CIUDADANO_ID, estado: 'RECOGIDO', page: 2, limit: 5 });

    expect(reporteRepo.listarPorCiudadano).toHaveBeenCalledWith(
      CIUDADANO_ID,
      { estado: 'RECOGIDO' },
      { page: 2, limit: 5 },
    );
  });

  it('limita el tamaño de página a 100 aunque el cliente pida más', async () => {
    const { reporteRepo, useCase } = crearDependencias();

    await useCase.execute({ ciudadanoId: CIUDADANO_ID, page: 1, limit: 5000 });

    expect(reporteRepo.listarPorCiudadano).toHaveBeenCalledWith(
      CIUDADANO_ID,
      { estado: undefined },
      { page: 1, limit: 100 },
    );
  });
});
