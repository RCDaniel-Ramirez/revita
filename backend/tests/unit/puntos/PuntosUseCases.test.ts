import { describe, expect, it, vi } from 'vitest';
import { ICanjeRepository } from '../../../src/application/ports/ICanjeRepository';
import {
  IPuntosRepository,
  MovimientoPuntosPublico,
} from '../../../src/application/ports/IPuntosRepository';
import { CanjearRecompensaUseCase } from '../../../src/application/use-cases/puntos/CanjearRecompensaUseCase';
import { ObtenerHistorialPuntosUseCase } from '../../../src/application/use-cases/puntos/ObtenerHistorialPuntosUseCase';
import { DomainError } from '../../../src/domain/errors/DomainError';

const CIUDADANO_ID = '66666666-6666-4666-8666-666666666666';

const movimientoGanado: MovimientoPuntosPublico = {
  id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  tipo: 'GANADO',
  puntos: 30,
  fecha: new Date('2026-02-01T00:00:00Z'),
  recoleccionId: '99999999-9999-4999-8999-999999999999',
  recompensaId: null,
  materialNombre: 'Plástico',
  pesoKg: 2.5,
  recompensaNombre: null,
};

const crearDependenciasHistorial = (
  opciones: { saldo?: number | null; items?: MovimientoPuntosPublico[] } = {},
) => {
  const saldo = opciones.saldo === undefined ? 30 : opciones.saldo;
  const items = opciones.items ?? [movimientoGanado];
  const puntosRepo: IPuntosRepository = {
    obtenerSaldo: vi.fn(async () => saldo),
    listarMovimientos: vi.fn(async () => ({ items, total: items.length })),
  };
  return {
    puntosRepo,
    useCase: new ObtenerHistorialPuntosUseCase(puntosRepo),
  };
};

describe('ObtenerHistorialPuntosUseCase (RF15)', () => {
  it('devuelve saldo, movimientos enriquecidos y paginación', async () => {
    const { puntosRepo, useCase } = crearDependenciasHistorial();

    const resultado = await useCase.execute({
      ciudadanoId: CIUDADANO_ID,
      page: 1,
      limit: 10,
    });

    expect(resultado).toEqual({
      saldoPuntos: 30,
      items: [movimientoGanado],
      total: 1,
      page: 1,
      limit: 10,
    });
    expect(puntosRepo.listarMovimientos).toHaveBeenCalledWith(
      CIUDADANO_ID,
      { tipo: undefined },
      { page: 1, limit: 10 },
    );
  });

  it('rechaza con 404 si el usuario no existe', async () => {
    const { puntosRepo, useCase } = crearDependenciasHistorial({ saldo: null });

    await expect(
      useCase.execute({ ciudadanoId: CIUDADANO_ID, page: 1, limit: 20 }),
    ).rejects.toMatchObject({ statusCode: 404, message: 'Usuario no encontrado.' });
    expect(puntosRepo.listarMovimientos).not.toHaveBeenCalled();
  });

  it('pasa el filtro de tipo al repositorio', async () => {
    const { puntosRepo, useCase } = crearDependenciasHistorial();

    await useCase.execute({
      ciudadanoId: CIUDADANO_ID,
      tipo: 'CANJEADO',
      page: 2,
      limit: 5,
    });

    expect(puntosRepo.listarMovimientos).toHaveBeenCalledWith(
      CIUDADANO_ID,
      { tipo: 'CANJEADO' },
      { page: 2, limit: 5 },
    );
  });

  it('aplica por defecto page=1 y limit=20', async () => {
    const { puntosRepo, useCase } = crearDependenciasHistorial();

    await useCase.execute({ ciudadanoId: CIUDADANO_ID, page: 0, limit: 0 });

    expect(puntosRepo.listarMovimientos).toHaveBeenCalledWith(
      CIUDADANO_ID,
      { tipo: undefined },
      { page: 1, limit: 20 },
    );
  });

  it('limita el tamaño de página a 100', async () => {
    const { puntosRepo, useCase } = crearDependenciasHistorial();

    await useCase.execute({ ciudadanoId: CIUDADANO_ID, page: 1, limit: 5000 });

    expect(puntosRepo.listarMovimientos).toHaveBeenCalledWith(
      CIUDADANO_ID,
      { tipo: undefined },
      { page: 1, limit: 100 },
    );
  });
});

const crearDependenciasCanje = (
  implementacion: ICanjeRepository['ejecutarCanjeAtomico'] = async () => ({
    movimientoId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    puntosDescontados: 200,
    saldoRestante: 50,
  }),
) => {
  const canjeRepo: ICanjeRepository = {
    ejecutarCanjeAtomico: vi.fn(implementacion),
  };
  return { canjeRepo, useCase: new CanjearRecompensaUseCase(canjeRepo) };
};

describe('CanjearRecompensaUseCase (RF16)', () => {
  it('delega el canje en el repositorio atómico', async () => {
    const { canjeRepo, useCase } = crearDependenciasCanje();

    const resultado = await useCase.execute({
      ciudadanoId: CIUDADANO_ID,
      recompensaId: 3,
    });

    expect(resultado).toEqual({
      movimientoId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      puntosDescontados: 200,
      saldoRestante: 50,
    });
    expect(canjeRepo.ejecutarCanjeAtomico).toHaveBeenCalledWith({
      ciudadanoId: CIUDADANO_ID,
      recompensaId: 3,
    });
  });

  it.each([0, -1, 1.5, Number.NaN])(
    'rechaza con 400 una recompensa inválida: %s',
    async (recompensaId) => {
      const { canjeRepo, useCase } = crearDependenciasCanje();

      await expect(
        useCase.execute({ ciudadanoId: CIUDADANO_ID, recompensaId }),
      ).rejects.toMatchObject({ statusCode: 400 });
      expect(canjeRepo.ejecutarCanjeAtomico).not.toHaveBeenCalled();
    },
  );

  it('propaga el rechazo por saldo insuficiente del repositorio', async () => {
    const { useCase } = crearDependenciasCanje(async () => {
      throw new DomainError('Saldo insuficiente para canjear esta recompensa.', 409);
    });

    await expect(
      useCase.execute({ ciudadanoId: CIUDADANO_ID, recompensaId: 1 }),
    ).rejects.toMatchObject({
      statusCode: 409,
      message: 'Saldo insuficiente para canjear esta recompensa.',
    });
  });
});
