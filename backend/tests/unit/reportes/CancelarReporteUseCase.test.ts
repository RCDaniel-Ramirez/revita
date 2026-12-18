import { describe, expect, it, vi } from 'vitest';
import { IReporteRepository } from '../../../src/application/ports/IReporteRepository';
import { CancelarReporteUseCase } from '../../../src/application/use-cases/reportes/CancelarReporteUseCase';
import { EstadoReporte, Reporte, ReporteProps } from '../../../src/domain/entities/Reporte';

const CIUDADANO_ID = '66666666-6666-4666-8666-666666666666';
const OTRO_CIUDADANO_ID = '77777777-7777-4777-8777-777777777777';

const base: ReporteProps = {
  id: '88888888-8888-4888-8888-888888888888',
  ciudadanoId: CIUDADANO_ID,
  materialId: 1,
  barrioId: 3,
  descripcion: 'Botellas',
  fotoUrl: '/uploads/11111111-1111-4111-8111-111111111111.jpg',
  latitud: 4.65,
  longitud: -74.05,
  estado: 'PENDIENTE',
  fechaCreacion: new Date('2026-02-01T00:00:00Z'),
};

const crearReporte = (overrides: Partial<ReporteProps> = {}): Reporte =>
  Reporte.rehidratar({ ...base, ...overrides });

const crearDependencias = (reporte: Reporte | null) => {
  const reporteRepo: IReporteRepository = {
    crear: vi.fn(),
    buscarPorId: vi.fn(async () => reporte),
    listarPorCiudadano: vi.fn(async () => ({ items: [], total: 0 })),
    listarPendientes: vi.fn(async () => ({ items: [], total: 0 })),
    cancelar: vi.fn(async () => crearReporte({ estado: 'CANCELADO' as EstadoReporte })),
  };
  return { reporteRepo, useCase: new CancelarReporteUseCase(reporteRepo) };
};

describe('CancelarReporteUseCase (RF10)', () => {
  it('cancela un reporte propio que sigue pendiente', async () => {
    const { reporteRepo, useCase } = crearDependencias(crearReporte());

    const resultado = await useCase.execute({
      reporteId: base.id,
      ciudadanoId: CIUDADANO_ID,
    });

    expect(resultado.estado).toBe('CANCELADO');
    expect(reporteRepo.cancelar).toHaveBeenCalledWith(base.id);
  });

  it('rechaza con 404 si el reporte no existe', async () => {
    const { reporteRepo, useCase } = crearDependencias(null);

    await expect(
      useCase.execute({ reporteId: base.id, ciudadanoId: CIUDADANO_ID }),
    ).rejects.toMatchObject({ statusCode: 404 });
    expect(reporteRepo.cancelar).not.toHaveBeenCalled();
  });

  it('rechaza con 403 si el reporte es de otro ciudadano', async () => {
    const { reporteRepo, useCase } = crearDependencias(crearReporte());

    await expect(
      useCase.execute({ reporteId: base.id, ciudadanoId: OTRO_CIUDADANO_ID }),
    ).rejects.toMatchObject({
      statusCode: 403,
      message: 'No puede cancelar un reporte que no le pertenece.',
    });
    expect(reporteRepo.cancelar).not.toHaveBeenCalled();
  });

  it('rechaza con 409 si el reporte ya fue recogido', async () => {
    const { reporteRepo, useCase } = crearDependencias(
      crearReporte({ estado: 'RECOGIDO' }),
    );

    await expect(
      useCase.execute({ reporteId: base.id, ciudadanoId: CIUDADANO_ID }),
    ).rejects.toMatchObject({
      statusCode: 409,
      message: 'Solo se pueden cancelar reportes pendientes.',
    });
    expect(reporteRepo.cancelar).not.toHaveBeenCalled();
  });

  it('rechaza con 409 si otro proceso lo cambió justo antes del UPDATE', async () => {
    const { reporteRepo, useCase } = crearDependencias(crearReporte());
    vi.mocked(reporteRepo.cancelar).mockResolvedValue(null);

    await expect(
      useCase.execute({ reporteId: base.id, ciudadanoId: CIUDADANO_ID }),
    ).rejects.toMatchObject({
      statusCode: 409,
      message: 'El reporte ya fue atendido por un gestor.',
    });
  });
});
