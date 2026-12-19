import { describe, expect, it, vi } from 'vitest';
import {
  ActualizarRecompensaData,
  CrearRecompensaData,
  IRecompensaRepository,
} from '../../../src/application/ports/IRecompensaRepository';
import { ActualizarRecompensaUseCase } from '../../../src/application/use-cases/recompensas/ActualizarRecompensaUseCase';
import { CambiarEstadoRecompensaUseCase } from '../../../src/application/use-cases/recompensas/CambiarEstadoRecompensaUseCase';
import { CrearRecompensaUseCase } from '../../../src/application/use-cases/recompensas/CrearRecompensaUseCase';
import { ListarRecompensasUseCase } from '../../../src/application/use-cases/recompensas/ListarRecompensasUseCase';
import { Recompensa } from '../../../src/domain/entities/Recompensa';

const base = {
  id: 3,
  nombre: 'Kit de reciclaje',
  descripcion: 'Bolsas reutilizables y guantes',
  costoPuntos: 200,
  activo: true,
};

const crearRecompensa = (overrides: Partial<typeof base> = {}): Recompensa =>
  Recompensa.rehidratar({ ...base, ...overrides });

const crearDependencias = (
  opciones: {
    existente?: Recompensa | null;
    nombreExiste?: boolean;
    items?: Recompensa[];
  } = {},
) => {
  const existente = opciones.existente === undefined ? crearRecompensa() : opciones.existente;
  const nombreExiste = opciones.nombreExiste ?? false;
  const items = opciones.items ?? [crearRecompensa()];

  const recompensaRepo: IRecompensaRepository = {
    crear: vi.fn(async (data: CrearRecompensaData) =>
      Recompensa.crear({ id: 4, ...data, activo: true }),
    ),
    buscarPorId: vi.fn(async () => existente),
    existePorNombre: vi.fn(async () => nombreExiste),
    actualizar: vi.fn(async (id: number, data: ActualizarRecompensaData) =>
      Recompensa.rehidratar({
        ...base,
        id,
        nombre: data.nombre ?? base.nombre,
        descripcion:
          data.descripcion === undefined ? base.descripcion : data.descripcion,
        costoPuntos: data.costoPuntos ?? base.costoPuntos,
      }),
    ),
    cambiarEstado: vi.fn(async (id: number, activo: boolean) =>
      Recompensa.rehidratar({ ...base, id, activo }),
    ),
    listar: vi.fn(async () => ({ items, total: items.length })),
  };

  return {
    recompensaRepo,
    crear: new CrearRecompensaUseCase(recompensaRepo),
    actualizar: new ActualizarRecompensaUseCase(recompensaRepo),
    cambiarEstado: new CambiarEstadoRecompensaUseCase(recompensaRepo),
    listar: new ListarRecompensasUseCase(recompensaRepo),
  };
};

describe('CrearRecompensaUseCase (RF17)', () => {
  it('crea la recompensa activa con su costo', async () => {
    const { recompensaRepo, crear } = crearDependencias();

    const resultado = await crear.execute({
      nombre: '  Taza ecológica  ',
      descripcion: '  Taza reutilizable  ',
      costoPuntos: 150,
    });

    expect(recompensaRepo.crear).toHaveBeenCalledWith({
      nombre: 'Taza ecológica',
      descripcion: 'Taza reutilizable',
      costoPuntos: 150,
    });
    expect(resultado).toMatchObject({
      id: 4,
      nombre: 'Taza ecológica',
      costoPuntos: 150,
      activo: true,
    });
  });

  it('rechaza con 409 un nombre ya existente', async () => {
    const { recompensaRepo, crear } = crearDependencias({ nombreExiste: true });

    await expect(
      crear.execute({ nombre: 'Kit de reciclaje', costoPuntos: 100 }),
    ).rejects.toMatchObject({
      statusCode: 409,
      message: 'Ya existe una recompensa con ese nombre.',
    });
    expect(recompensaRepo.crear).not.toHaveBeenCalled();
  });

  it.each([
    { nombre: '   ', costoPuntos: 100 },
    { nombre: 'Válida', costoPuntos: 0 },
    { nombre: 'Válida', costoPuntos: -5 },
    { nombre: 'Válida', costoPuntos: 10.5 },
    { nombre: 'x'.repeat(121), costoPuntos: 100 },
  ])('rechaza con 400 datos inválidos: %o', async (input) => {
    const { recompensaRepo, crear } = crearDependencias();

    await expect(crear.execute(input)).rejects.toMatchObject({ statusCode: 400 });
    expect(recompensaRepo.crear).not.toHaveBeenCalled();
  });
});

describe('ActualizarRecompensaUseCase (RF17)', () => {
  it('actualiza solo los campos enviados', async () => {
    const { recompensaRepo, actualizar } = crearDependencias();

    const resultado = await actualizar.execute({ id: 3, costoPuntos: 250 });

    expect(recompensaRepo.actualizar).toHaveBeenCalledWith(3, {
      nombre: 'Kit de reciclaje',
      descripcion: 'Bolsas reutilizables y guantes',
      costoPuntos: 250,
    });
    expect(recompensaRepo.existePorNombre).not.toHaveBeenCalled();
    expect(resultado.costoPuntos).toBe(250);
  });

  it('permite cambiar el costo aunque la recompensa ya tenga canjes', async () => {
    // El caso de uso no consulta canjes: el historial conserva los puntos ya
    // descontados en cada movimiento.
    const { actualizar } = crearDependencias();

    const resultado = await actualizar.execute({ id: 3, costoPuntos: 300 });

    expect(resultado.costoPuntos).toBe(300);
  });

  it('rechaza con 400 si no se envía ningún campo', async () => {
    const { recompensaRepo, actualizar } = crearDependencias();

    await expect(actualizar.execute({ id: 3 })).rejects.toMatchObject({
      statusCode: 400,
      message: 'Debe indicar al menos un campo para actualizar la recompensa.',
    });
    expect(recompensaRepo.actualizar).not.toHaveBeenCalled();
  });

  it('rechaza con 404 si la recompensa no existe', async () => {
    const { recompensaRepo, actualizar } = crearDependencias({ existente: null });

    await expect(
      actualizar.execute({ id: 99, costoPuntos: 100 }),
    ).rejects.toMatchObject({ statusCode: 404 });
    expect(recompensaRepo.actualizar).not.toHaveBeenCalled();
  });

  it('rechaza con 409 si el nuevo nombre pertenece a otra recompensa', async () => {
    const { recompensaRepo, actualizar } = crearDependencias({
      nombreExiste: true,
    });

    await expect(
      actualizar.execute({ id: 3, nombre: 'Bono de mercado' }),
    ).rejects.toMatchObject({ statusCode: 409 });
    expect(recompensaRepo.existePorNombre).toHaveBeenCalledWith(
      'Bono de mercado',
      3,
    );
    expect(recompensaRepo.actualizar).not.toHaveBeenCalled();
  });

  it('permite reenviar el mismo nombre sin comprobar duplicados', async () => {
    const { recompensaRepo, actualizar } = crearDependencias({
      nombreExiste: true,
    });

    await actualizar.execute({ id: 3, nombre: 'Kit de reciclaje', costoPuntos: 220 });

    expect(recompensaRepo.existePorNombre).not.toHaveBeenCalled();
    expect(recompensaRepo.actualizar).toHaveBeenCalled();
  });
});

describe('CambiarEstadoRecompensaUseCase (RF17)', () => {
  it('desactiva una recompensa existente', async () => {
    const { recompensaRepo, cambiarEstado } = crearDependencias();

    const resultado = await cambiarEstado.execute({ id: 3, activo: false });

    expect(recompensaRepo.cambiarEstado).toHaveBeenCalledWith(3, false);
    expect(resultado.activo).toBe(false);
  });

  it('rechaza con 404 si la recompensa no existe', async () => {
    const { recompensaRepo, cambiarEstado } = crearDependencias({ existente: null });

    await expect(
      cambiarEstado.execute({ id: 99, activo: false }),
    ).rejects.toMatchObject({ statusCode: 404 });
    expect(recompensaRepo.cambiarEstado).not.toHaveBeenCalled();
  });
});

describe('ListarRecompensasUseCase (RF16, RF17)', () => {
  it('pasa el filtro de activo y devuelve la paginación', async () => {
    const { recompensaRepo, listar } = crearDependencias();

    const resultado = await listar.execute({ activo: true, page: 1, limit: 10 });

    expect(recompensaRepo.listar).toHaveBeenCalledWith(
      { activo: true },
      { page: 1, limit: 10 },
    );
    expect(resultado.items[0]).toMatchObject({ id: 3, costoPuntos: 200 });
    expect(resultado.total).toBe(1);
  });

  it('sin filtro devuelve también las inactivas (vista admin)', async () => {
    const { recompensaRepo, listar } = crearDependencias();

    await listar.execute({ page: 1, limit: 20 });

    expect(recompensaRepo.listar).toHaveBeenCalledWith(
      { activo: undefined },
      { page: 1, limit: 20 },
    );
  });

  it('limita el tamaño de página a 100', async () => {
    const { recompensaRepo, listar } = crearDependencias();

    await listar.execute({ page: 1, limit: 5000 });

    expect(recompensaRepo.listar).toHaveBeenCalledWith(
      { activo: undefined },
      { page: 1, limit: 100 },
    );
  });
});
