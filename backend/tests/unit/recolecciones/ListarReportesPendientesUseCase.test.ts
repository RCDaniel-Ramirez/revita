import { describe, expect, it, vi } from 'vitest';
import { IReporteRepository } from '../../../src/application/ports/IReporteRepository';
import { ListarReportesPendientesUseCase } from '../../../src/application/use-cases/recolecciones/ListarReportesPendientesUseCase';

const pendienteEjemplo = {
  id: '88888888-8888-4888-8888-888888888888',
  ciudadanoId: '66666666-6666-4666-8666-666666666666',
  materialId: 1,
  materialNombre: 'Plástico',
  barrioId: 2,
  barrioNombre: 'La Esperanza',
  descripcion: 'Botellas',
  fotoUrl: '/uploads/11111111-1111-4111-8111-111111111111.jpg',
  latitud: 4.65,
  longitud: -74.05,
  fechaCreacion: new Date('2026-02-01T00:00:00Z'),
};

const crearDependencias = () => {
  const reporteRepo: IReporteRepository = {
    crear: vi.fn(),
    buscarPorId: vi.fn(async () => null),
    listarPorCiudadano: vi.fn(async () => ({ items: [], total: 0 })),
    listarPendientes: vi.fn(async () => ({ items: [pendienteEjemplo], total: 1 })),
    cancelar: vi.fn(async () => null),
  };
  return { reporteRepo, useCase: new ListarReportesPendientesUseCase(reporteRepo) };
};

describe('ListarReportesPendientesUseCase (RF11)', () => {
  it('pasa los filtros de barrio y material y devuelve la paginación', async () => {
    const { reporteRepo, useCase } = crearDependencias();

    const resultado = await useCase.execute({
      barrioId: 2,
      materialId: 1,
      page: 1,
      limit: 10,
    });

    expect(reporteRepo.listarPendientes).toHaveBeenCalledWith(
      { barrioId: 2, materialId: 1 },
      { page: 1, limit: 10 },
    );
    expect(resultado).toEqual({
      items: [pendienteEjemplo],
      total: 1,
      page: 1,
      limit: 10,
    });
  });

  it('aplica valores por defecto si la paginación falta', async () => {
    const { reporteRepo, useCase } = crearDependencias();

    const resultado = await useCase.execute({ page: 0, limit: 0 });

    expect(reporteRepo.listarPendientes).toHaveBeenCalledWith(
      { barrioId: undefined, materialId: undefined },
      { page: 1, limit: 20 },
    );
    expect(resultado.page).toBe(1);
    expect(resultado.limit).toBe(20);
  });

  it('limita el tamaño de página a 100 aunque el cliente pida más', async () => {
    const { reporteRepo, useCase } = crearDependencias();

    await useCase.execute({ page: 1, limit: 5000 });

    expect(reporteRepo.listarPendientes).toHaveBeenCalledWith(
      { barrioId: undefined, materialId: undefined },
      { page: 1, limit: 100 },
    );
  });
});
