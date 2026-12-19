import { describe, expect, it, vi } from 'vitest';
import {
  ActualizarBarrioData,
  CrearBarrioData,
  FiltrosBarrios,
  ICatalogoBarriosRepository,
} from '../../../src/application/ports/IBarrioRepository';
import {
  ActualizarMaterialData,
  CrearMaterialData,
  FiltrosMateriales,
  ICatalogoMaterialesRepository,
} from '../../../src/application/ports/IMaterialRepository';
import { Paginacion } from '../../../src/application/ports/paginacion';
import { ActualizarBarrioUseCase } from '../../../src/application/use-cases/catalogos/ActualizarBarrioUseCase';
import { ActualizarMaterialUseCase } from '../../../src/application/use-cases/catalogos/ActualizarMaterialUseCase';
import { CambiarEstadoBarrioUseCase } from '../../../src/application/use-cases/catalogos/CambiarEstadoBarrioUseCase';
import { CambiarEstadoMaterialUseCase } from '../../../src/application/use-cases/catalogos/CambiarEstadoMaterialUseCase';
import { CrearBarrioUseCase } from '../../../src/application/use-cases/catalogos/CrearBarrioUseCase';
import { CrearMaterialUseCase } from '../../../src/application/use-cases/catalogos/CrearMaterialUseCase';
import { ListarBarriosActivosUseCase } from '../../../src/application/use-cases/catalogos/ListarBarriosActivosUseCase';
import { ListarBarriosUseCase } from '../../../src/application/use-cases/catalogos/ListarBarriosUseCase';
import { ListarMaterialesActivosUseCase } from '../../../src/application/use-cases/catalogos/ListarMaterialesActivosUseCase';
import { ListarMaterialesUseCase } from '../../../src/application/use-cases/catalogos/ListarMaterialesUseCase';
import { Barrio } from '../../../src/domain/entities/Barrio';
import { Material } from '../../../src/domain/entities/Material';

const barrioBase = { id: 2, nombre: 'La Esperanza', activo: true };

const crearDependenciasBarrios = (
  opciones: {
    existente?: Barrio | null;
    nombreExiste?: boolean;
    items?: Barrio[];
  } = {},
) => {
  const existente =
    opciones.existente === undefined
      ? Barrio.rehidratar(barrioBase)
      : opciones.existente;
  const nombreExiste = opciones.nombreExiste ?? false;
  const items = opciones.items ?? [Barrio.rehidratar(barrioBase)];

  const barrioRepo: ICatalogoBarriosRepository = {
    existeActivo: vi.fn(async () => existente?.activo ?? false),
    crear: vi.fn(async (data: CrearBarrioData) =>
      Barrio.crear({ id: 10, nombre: data.nombre }),
    ),
    buscarPorId: vi.fn(async () => existente),
    existePorNombre: vi.fn(async () => nombreExiste),
    actualizar: vi.fn(async (id: number, data: ActualizarBarrioData) =>
      Barrio.rehidratar({
        ...barrioBase,
        id,
        nombre: data.nombre ?? barrioBase.nombre,
      }),
    ),
    cambiarEstado: vi.fn(async (id: number, activo: boolean) =>
      Barrio.rehidratar({ ...barrioBase, id, activo }),
    ),
    listar: vi.fn(async (_filtros: FiltrosBarrios, _p: Paginacion) => ({
      items,
      total: items.length,
    })),
    listarActivos: vi.fn(async () => items.filter((b) => b.activo)),
  };

  return {
    barrioRepo,
    crear: new CrearBarrioUseCase(barrioRepo),
    actualizar: new ActualizarBarrioUseCase(barrioRepo),
    cambiarEstado: new CambiarEstadoBarrioUseCase(barrioRepo),
    listar: new ListarBarriosUseCase(barrioRepo),
    listarActivos: new ListarBarriosActivosUseCase(barrioRepo),
  };
};

const materialBase = {
  id: 1,
  nombre: 'Plástico',
  puntosPorKilo: 12,
  activo: true,
};

const crearDependenciasMateriales = (
  opciones: {
    existente?: Material | null;
    nombreExiste?: boolean;
    items?: Material[];
  } = {},
) => {
  const existente =
    opciones.existente === undefined
      ? Material.rehidratar(materialBase)
      : opciones.existente;
  const nombreExiste = opciones.nombreExiste ?? false;
  const items = opciones.items ?? [Material.rehidratar(materialBase)];

  const materialRepo: ICatalogoMaterialesRepository = {
    existeActivo: vi.fn(async () => existente?.activo ?? false),
    crear: vi.fn(async (data: CrearMaterialData) =>
      Material.crear({
        id: 20,
        nombre: data.nombre,
        puntosPorKilo: data.puntosPorKilo,
      }),
    ),
    buscarPorId: vi.fn(async () => existente),
    existePorNombre: vi.fn(async () => nombreExiste),
    actualizar: vi.fn(async (id: number, data: ActualizarMaterialData) =>
      Material.rehidratar({
        ...materialBase,
        id,
        nombre: data.nombre ?? materialBase.nombre,
        puntosPorKilo: data.puntosPorKilo ?? materialBase.puntosPorKilo,
      }),
    ),
    cambiarEstado: vi.fn(async (id: number, activo: boolean) =>
      Material.rehidratar({ ...materialBase, id, activo }),
    ),
    listar: vi.fn(async (_filtros: FiltrosMateriales, _p: Paginacion) => ({
      items,
      total: items.length,
    })),
    listarActivos: vi.fn(async () => items.filter((m) => m.activo)),
  };

  return {
    materialRepo,
    crear: new CrearMaterialUseCase(materialRepo),
    actualizar: new ActualizarMaterialUseCase(materialRepo),
    cambiarEstado: new CambiarEstadoMaterialUseCase(materialRepo),
    listar: new ListarMaterialesUseCase(materialRepo),
    listarActivos: new ListarMaterialesActivosUseCase(materialRepo),
  };
};

describe('Entidades Barrio y Material (RF19)', () => {
  it('Barrio recorta el nombre, nace activo y permite editar y cambiar estado sin mutar', () => {
    const barrio = Barrio.crear({ id: 0, nombre: '  Centro  ' });

    expect(barrio.aPublico()).toEqual({
      id: 0,
      nombre: 'Centro',
      activo: true,
    });
    expect(barrio.actualizar({ nombre: 'Centro Histórico' }).nombre).toBe(
      'Centro Histórico',
    );
    expect(barrio.nombre).toBe('Centro');
    expect(barrio.cambiarEstado(false).estaActivo()).toBe(false);
    expect(barrio.estaActivo()).toBe(true);
  });

  it('Barrio rechaza nombre vacío o mayor a 100 caracteres', () => {
    expect(() => Barrio.crear({ id: 0, nombre: '   ' })).toThrow(
      'El nombre del barrio es obligatorio.',
    );
    expect(() =>
      Barrio.crear({ id: 0, nombre: 'x'.repeat(101) }),
    ).toThrow('no puede superar 100 caracteres');
  });

  it('Material recorta el nombre, nace activo y permite editar tarifa sin mutar', () => {
    const material = Material.crear({
      id: 0,
      nombre: '  Cartón  ',
      puntosPorKilo: 8,
    });

    expect(material.aPublico()).toEqual({
      id: 0,
      nombre: 'Cartón',
      puntosPorKilo: 8,
      activo: true,
    });
    const editado = material.actualizar({ puntosPorKilo: 10 });
    expect(editado.puntosPorKilo).toBe(10);
    expect(material.puntosPorKilo).toBe(8);
    expect(material.cambiarEstado(false).estaActivo()).toBe(false);
  });

  it.each([0, -1, 1.5, 1_000_001, Number.NaN])(
    'Material rechaza puntos por kilo inválidos: %s',
    (puntosPorKilo) => {
      expect(() =>
        Material.crear({ id: 0, nombre: 'Vidrio', puntosPorKilo }),
      ).toThrow('Los puntos por kilo deben ser un entero positivo válido.');
    },
  );

  it('Material rechaza nombre vacío o mayor a 80 caracteres', () => {
    expect(() =>
      Material.crear({ id: 0, nombre: '  ', puntosPorKilo: 5 }),
    ).toThrow('El nombre del material es obligatorio.');
    expect(() =>
      Material.crear({ id: 0, nombre: 'x'.repeat(81), puntosPorKilo: 5 }),
    ).toThrow('no puede superar 80 caracteres');
  });
});

describe('Casos de uso de barrios (RF19)', () => {
  it('crea un barrio con nombre recortado y activo', async () => {
    const { barrioRepo, crear } = crearDependenciasBarrios();

    const resultado = await crear.execute({ nombre: '  Nuevo Barrio  ' });

    expect(barrioRepo.crear).toHaveBeenCalledWith({
      nombre: 'Nuevo Barrio',
    });
    expect(resultado).toEqual({
      id: 10,
      nombre: 'Nuevo Barrio',
      activo: true,
    });
  });

  it('rechaza con 409 un barrio con nombre existente', async () => {
    const { barrioRepo, crear } = crearDependenciasBarrios({
      nombreExiste: true,
    });

    await expect(crear.execute({ nombre: 'centro' })).rejects.toMatchObject({
      statusCode: 409,
      message: 'Ya existe un barrio con ese nombre.',
    });
    expect(barrioRepo.crear).not.toHaveBeenCalled();
  });

  it.each(['', '   ', 'x'.repeat(101)])(
    'rechaza con 400 un nombre de barrio inválido: "%s"',
    async (nombre) => {
      const { barrioRepo, crear } = crearDependenciasBarrios();

      await expect(crear.execute({ nombre })).rejects.toMatchObject({
        statusCode: 400,
      });
      expect(barrioRepo.crear).not.toHaveBeenCalled();
    },
  );

  it('actualiza el nombre de un barrio existente', async () => {
    const { barrioRepo, actualizar } = crearDependenciasBarrios();

    const resultado = await actualizar.execute({
      id: 2,
      nombre: '  La Esperanza Norte ',
    });

    expect(barrioRepo.existePorNombre).toHaveBeenCalledWith(
      'La Esperanza Norte',
      2,
    );
    expect(barrioRepo.actualizar).toHaveBeenCalledWith(2, {
      nombre: 'La Esperanza Norte',
    });
    expect(resultado.nombre).toBe('La Esperanza Norte');
  });

  it('rechaza con 400 actualizar barrio sin nombre', async () => {
    const { barrioRepo, actualizar } = crearDependenciasBarrios();

    await expect(actualizar.execute({ id: 2 })).rejects.toMatchObject({
      statusCode: 400,
      message: 'Debe indicar el nombre a actualizar.',
    });
    expect(barrioRepo.buscarPorId).not.toHaveBeenCalled();
  });

  it('rechaza con 404 actualizar un barrio inexistente', async () => {
    const { barrioRepo, actualizar } = crearDependenciasBarrios({
      existente: null,
    });

    await expect(
      actualizar.execute({ id: 99, nombre: 'Otro' }),
    ).rejects.toMatchObject({ statusCode: 404 });
    expect(barrioRepo.actualizar).not.toHaveBeenCalled();
  });

  it('rechaza con 409 si el nuevo nombre pertenece a otro barrio', async () => {
    const { barrioRepo, actualizar } = crearDependenciasBarrios({
      nombreExiste: true,
    });

    await expect(
      actualizar.execute({ id: 2, nombre: 'Centro' }),
    ).rejects.toMatchObject({ statusCode: 409 });
    expect(barrioRepo.actualizar).not.toHaveBeenCalled();
  });

  it('no consulta duplicados si el nombre no cambia (sin distinguir mayúsculas)', async () => {
    const { barrioRepo, actualizar } = crearDependenciasBarrios({
      nombreExiste: true,
    });

    await actualizar.execute({ id: 2, nombre: 'la esperanza' });

    expect(barrioRepo.existePorNombre).not.toHaveBeenCalled();
    expect(barrioRepo.actualizar).toHaveBeenCalledWith(2, {
      nombre: 'la esperanza',
    });
  });

  it('devuelve 404 si el barrio desaparece entre la lectura y la escritura', async () => {
    const { barrioRepo, actualizar } = crearDependenciasBarrios();
    vi.mocked(barrioRepo.actualizar).mockResolvedValueOnce(null);

    await expect(
      actualizar.execute({ id: 2, nombre: 'Otro nombre' }),
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  it('cambia el estado de un barrio y rechaza inexistentes con 404', async () => {
    const { barrioRepo, cambiarEstado } = crearDependenciasBarrios();

    const desactivado = await cambiarEstado.execute({ id: 2, activo: false });
    expect(barrioRepo.cambiarEstado).toHaveBeenCalledWith(2, false);
    expect(desactivado.activo).toBe(false);

    const { cambiarEstado: cambiarEstadoInexistente } =
      crearDependenciasBarrios({ existente: null });
    await expect(
      cambiarEstadoInexistente.execute({ id: 99, activo: false }),
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  it('lista barrios con filtro y paginación, con tope de 100', async () => {
    const { barrioRepo, listar } = crearDependenciasBarrios();

    const resultado = await listar.execute({
      activo: true,
      page: 2,
      limit: 500,
    });

    expect(barrioRepo.listar).toHaveBeenCalledWith(
      { activo: true },
      { page: 2, limit: 100 },
    );
    expect(resultado).toMatchObject({
      items: [{ id: 2, nombre: 'La Esperanza', activo: true }],
      total: 1,
      page: 2,
      limit: 100,
    });
  });

  it('lista barrios con valores por defecto si la paginación es inválida', async () => {
    const { barrioRepo, listar } = crearDependenciasBarrios();

    await listar.execute({ page: 0, limit: -3 });

    expect(barrioRepo.listar).toHaveBeenCalledWith(
      { activo: undefined },
      { page: 1, limit: 20 },
    );
  });

  it('lista solo los barrios activos para el catálogo público', async () => {
    const items = [
      Barrio.rehidratar({ id: 1, nombre: 'Centro', activo: true }),
      Barrio.rehidratar({ id: 2, nombre: 'Antiguo', activo: false }),
    ];
    const { barrioRepo, listarActivos } = crearDependenciasBarrios({ items });

    const resultado = await listarActivos.execute();

    expect(barrioRepo.listarActivos).toHaveBeenCalledTimes(1);
    expect(resultado).toEqual([{ id: 1, nombre: 'Centro', activo: true }]);
  });
});

describe('Casos de uso de materiales (RF19)', () => {
  it('crea un material activo con su tarifa', async () => {
    const { materialRepo, crear } = crearDependenciasMateriales();

    const resultado = await crear.execute({
      nombre: '  Tetra Pak  ',
      puntosPorKilo: 4,
    });

    expect(materialRepo.crear).toHaveBeenCalledWith({
      nombre: 'Tetra Pak',
      puntosPorKilo: 4,
    });
    expect(resultado).toEqual({
      id: 20,
      nombre: 'Tetra Pak',
      puntosPorKilo: 4,
      activo: true,
    });
  });

  it('rechaza con 409 un material con nombre existente', async () => {
    const { materialRepo, crear } = crearDependenciasMateriales({
      nombreExiste: true,
    });

    await expect(
      crear.execute({ nombre: 'plástico', puntosPorKilo: 10 }),
    ).rejects.toMatchObject({
      statusCode: 409,
      message: 'Ya existe un material con ese nombre.',
    });
    expect(materialRepo.crear).not.toHaveBeenCalled();
  });

  it.each([
    { nombre: '   ', puntosPorKilo: 5 },
    { nombre: 'Válido', puntosPorKilo: 0 },
    { nombre: 'Válido', puntosPorKilo: -2 },
    { nombre: 'Válido', puntosPorKilo: 2.5 },
    { nombre: 'Válido', puntosPorKilo: 1_000_001 },
    { nombre: 'x'.repeat(81), puntosPorKilo: 5 },
  ])('rechaza con 400 datos inválidos de material: %o', async (input) => {
    const { materialRepo, crear } = crearDependenciasMateriales();

    await expect(crear.execute(input)).rejects.toMatchObject({
      statusCode: 400,
    });
    expect(materialRepo.crear).not.toHaveBeenCalled();
  });

  it('actualiza solo la tarifa sin comprobar duplicados', async () => {
    const { materialRepo, actualizar } = crearDependenciasMateriales();

    const resultado = await actualizar.execute({ id: 1, puntosPorKilo: 15 });

    expect(materialRepo.existePorNombre).not.toHaveBeenCalled();
    expect(materialRepo.actualizar).toHaveBeenCalledWith(1, {
      nombre: 'Plástico',
      puntosPorKilo: 15,
    });
    expect(resultado.puntosPorKilo).toBe(15);
  });

  it('actualiza nombre y tarifa a la vez y comprueba duplicados excluyendo el propio id', async () => {
    const { materialRepo, actualizar } = crearDependenciasMateriales();

    const resultado = await actualizar.execute({
      id: 1,
      nombre: '  Plástico PET ',
      puntosPorKilo: 14,
    });

    expect(materialRepo.existePorNombre).toHaveBeenCalledWith(
      'Plástico PET',
      1,
    );
    expect(resultado).toMatchObject({
      nombre: 'Plástico PET',
      puntosPorKilo: 14,
    });
  });

  it('no comprueba duplicados si el nombre no cambia', async () => {
    const { materialRepo, actualizar } = crearDependenciasMateriales({
      nombreExiste: true,
    });

    await actualizar.execute({ id: 1, nombre: 'PLÁSTICO', puntosPorKilo: 13 });

    expect(materialRepo.existePorNombre).not.toHaveBeenCalled();
    expect(materialRepo.actualizar).toHaveBeenCalled();
  });

  it('rechaza con 400 actualizar material sin campos', async () => {
    const { materialRepo, actualizar } = crearDependenciasMateriales();

    await expect(actualizar.execute({ id: 1 })).rejects.toMatchObject({
      statusCode: 400,
      message: 'Debe indicar al menos un campo para actualizar el material.',
    });
    expect(materialRepo.buscarPorId).not.toHaveBeenCalled();
  });

  it('rechaza con 404 actualizar un material inexistente', async () => {
    const { materialRepo, actualizar } = crearDependenciasMateriales({
      existente: null,
    });

    await expect(
      actualizar.execute({ id: 99, puntosPorKilo: 9 }),
    ).rejects.toMatchObject({ statusCode: 404 });
    expect(materialRepo.actualizar).not.toHaveBeenCalled();
  });

  it('rechaza con 409 si el nombre pertenece a otro material', async () => {
    const { materialRepo, actualizar } = crearDependenciasMateriales({
      nombreExiste: true,
    });

    await expect(
      actualizar.execute({ id: 1, nombre: 'Cartón' }),
    ).rejects.toMatchObject({ statusCode: 409 });
    expect(materialRepo.actualizar).not.toHaveBeenCalled();
  });

  it('rechaza con 400 una tarifa inválida al actualizar', async () => {
    const { materialRepo, actualizar } = crearDependenciasMateriales();

    await expect(
      actualizar.execute({ id: 1, puntosPorKilo: 0 }),
    ).rejects.toMatchObject({ statusCode: 400 });
    expect(materialRepo.actualizar).not.toHaveBeenCalled();
  });

  it('devuelve 404 si el material desaparece entre la lectura y la escritura', async () => {
    const { materialRepo, actualizar } = crearDependenciasMateriales();
    vi.mocked(materialRepo.actualizar).mockResolvedValueOnce(null);

    await expect(
      actualizar.execute({ id: 1, puntosPorKilo: 9 }),
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  it('cambia el estado de un material y rechaza inexistentes con 404', async () => {
    const { materialRepo, cambiarEstado } = crearDependenciasMateriales();

    const desactivado = await cambiarEstado.execute({ id: 1, activo: false });
    expect(materialRepo.cambiarEstado).toHaveBeenCalledWith(1, false);
    expect(desactivado.activo).toBe(false);

    const { cambiarEstado: cambiarEstadoInexistente } =
      crearDependenciasMateriales({ existente: null });
    await expect(
      cambiarEstadoInexistente.execute({ id: 99, activo: false }),
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  it('lista materiales con filtro y paginación, con tope de 100', async () => {
    const { materialRepo, listar } = crearDependenciasMateriales();

    const resultado = await listar.execute({
      activo: false,
      page: 3,
      limit: 500,
    });

    expect(materialRepo.listar).toHaveBeenCalledWith(
      { activo: false },
      { page: 3, limit: 100 },
    );
    expect(resultado).toMatchObject({
      items: [
        { id: 1, nombre: 'Plástico', puntosPorKilo: 12, activo: true },
      ],
      total: 1,
      page: 3,
      limit: 100,
    });
  });

  it('lista materiales con valores por defecto si la paginación es inválida', async () => {
    const { materialRepo, listar } = crearDependenciasMateriales();

    await listar.execute({ page: 0, limit: 0 });

    expect(materialRepo.listar).toHaveBeenCalledWith(
      { activo: undefined },
      { page: 1, limit: 20 },
    );
  });

  it('lista solo los materiales activos para el catálogo público', async () => {
    const items = [
      Material.rehidratar(materialBase),
      Material.rehidratar({
        id: 3,
        nombre: 'Antiguo',
        puntosPorKilo: 2,
        activo: false,
      }),
    ];
    const { materialRepo, listarActivos } = crearDependenciasMateriales({
      items,
    });

    const resultado = await listarActivos.execute();

    expect(materialRepo.listarActivos).toHaveBeenCalledTimes(1);
    expect(resultado).toEqual([
      { id: 1, nombre: 'Plástico', puntosPorKilo: 12, activo: true },
    ]);
  });
});
