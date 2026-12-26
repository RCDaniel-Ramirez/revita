import { describe, expect, it, vi } from 'vitest';
import { IMaterialRepository } from '../../../src/application/ports/IMaterialRepository';
import {
  CrearReporteData,
  IReporteRepository,
} from '../../../src/application/ports/IReporteRepository';
import { IUsuarioRepository } from '../../../src/application/ports/IUsuarioRepository';
import {
  CrearReporteInput,
  CrearReporteUseCase,
} from '../../../src/application/use-cases/reportes/CrearReporteUseCase';
import { Reporte } from '../../../src/domain/entities/Reporte';
import { Usuario, UsuarioProps } from '../../../src/domain/entities/Usuario';

const usuarioBase: UsuarioProps = {
  id: '66666666-6666-4666-8666-666666666666',
  nombre: 'Ciudadana Uno',
  correo: 'ciudadana@correo.com',
  telefono: '3001234567',
  passwordHash: 'hash',
  rol: 'CIUDADANO',
  barrioId: 3,
  ciudad: null,
  direccion: null,
  saldoPuntos: 0,
  activo: true,
  aceptaDatos: true,
  fechaAceptacionDatos: new Date('2026-01-01T00:00:00Z'),
  fechaRegistro: new Date('2026-01-01T00:00:00Z'),
};

const crearUsuario = (overrides: Partial<UsuarioProps> = {}): Usuario =>
  Usuario.rehidratar({ ...usuarioBase, ...overrides });

const inputValido: CrearReporteInput = {
  ciudadanoId: usuarioBase.id,
  materialId: 1,
  descripcion: 'Botellas plásticas limpias',
  fotoUrl: '/uploads/11111111-1111-4111-8111-111111111111.jpg',
  latitud: 4.65,
  longitud: -74.05,
};

const crearDependencias = (
  opciones: { usuario?: Usuario | null; materialActivo?: boolean } = {},
) => {
  const usuario = opciones.usuario === undefined ? crearUsuario() : opciones.usuario;
  const materialActivo = opciones.materialActivo ?? true;

  const usuarioRepo: IUsuarioRepository = {
    buscarPorCorreo: vi.fn(async () => null),
    buscarPorId: vi.fn(async () => usuario),
    existePorCorreo: vi.fn(async () => false),
    crear: vi.fn(),
    listar: vi.fn(async () => ({ items: [], total: 0, page: 1, limit: 20 })),
    actualizarPerfil: vi.fn(async () => {
      throw new Error('no usado en esta prueba');
    }),
    actualizarRolYRevocarSesiones: vi.fn(async () => {
      throw new Error('no usado en esta prueba');
    }),
    actualizarActivoYRevocarSesiones: vi.fn(async () => {
      throw new Error('no usado en esta prueba');
    }),
    actualizarActivo: vi.fn(async () => {
      throw new Error('no usado en esta prueba');
    }),
    actualizarPerfilYRevocarSesiones: vi.fn(async () => {
      throw new Error('no usado en esta prueba');
    }),
  };
  const materialRepo: IMaterialRepository = {
    existeActivo: vi.fn(async () => materialActivo),
  };
  const reporteRepo: IReporteRepository = {
    crear: vi.fn(async (data: CrearReporteData) =>
      Reporte.rehidratar({
        id: data.id,
        ciudadanoId: data.ciudadanoId,
        materialId: data.materialId,
        barrioId: data.barrioId,
        descripcion: data.descripcion,
        direccion: data.direccion,
        fotoUrl: data.fotoUrl,
        latitud: data.latitud,
        longitud: data.longitud,
        estado: 'PENDIENTE',
        fechaCreacion: new Date('2026-02-01T00:00:00Z'),
      }),
    ),
    buscarPorId: vi.fn(async () => null),
    listarPorCiudadano: vi.fn(async () => ({ items: [], total: 0 })),
    listarPendientes: vi.fn(async () => ({ items: [], total: 0 })),
    cancelar: vi.fn(async () => null),
  };

  return {
    usuarioRepo,
    materialRepo,
    reporteRepo,
    useCase: new CrearReporteUseCase(usuarioRepo, materialRepo, reporteRepo),
  };
};

describe('CrearReporteUseCase (RF08, RF09)', () => {
  it('crea el reporte en estado PENDIENTE con el barrio del perfil', async () => {
    const { reporteRepo, useCase } = crearDependencias();

    const resultado = await useCase.execute(inputValido);

    expect(resultado.estado).toBe('PENDIENTE');
    expect(resultado.barrioId).toBe(3);
    expect(resultado.latitud).toBe(4.65);
    expect(resultado.longitud).toBe(-74.05);
    expect(reporteRepo.crear).toHaveBeenCalledWith(
      expect.objectContaining({
        ciudadanoId: usuarioBase.id,
        materialId: 1,
        barrioId: 3,
        fotoUrl: inputValido.fotoUrl,
      }),
    );
  });

  it('crea un reporte sin foto (fotoUrl null) y con direccion manual', async () => {
    const { reporteRepo, useCase } = crearDependencias();

    const resultado = await useCase.execute({
      ciudadanoId: usuarioBase.id,
      materialId: 1,
      direccion: '  Calle 10 #5-20  ',
    });

    expect(resultado.fotoUrl).toBeNull();
    expect(resultado.direccion).toBe('Calle 10 #5-20');
    expect(reporteRepo.crear).toHaveBeenCalledWith(
      expect.objectContaining({
        fotoUrl: null,
        direccion: 'Calle 10 #5-20',
      }),
    );
  });

  it('convierte una descripción vacía en null', async () => {
    const { useCase } = crearDependencias();

    const resultado = await useCase.execute({ ...inputValido, descripcion: '   ' });

    expect(resultado.descripcion).toBeNull();
  });

  it('rechaza un material inactivo o inexistente con 400', async () => {
    const { reporteRepo, useCase } = crearDependencias({ materialActivo: false });

    await expect(useCase.execute(inputValido)).rejects.toMatchObject({
      statusCode: 400,
      message: 'El material seleccionado no existe o está inactivo.',
    });
    expect(reporteRepo.crear).not.toHaveBeenCalled();
  });

  it('rechaza a un usuario sin barrio asignado con 400', async () => {
    const { reporteRepo, useCase } = crearDependencias({
      usuario: crearUsuario({ barrioId: null }),
    });

    await expect(useCase.execute(inputValido)).rejects.toMatchObject({ statusCode: 400 });
    expect(reporteRepo.crear).not.toHaveBeenCalled();
  });

  it('rechaza un usuario desactivado o inexistente con 404', async () => {
    const { useCase } = crearDependencias({ usuario: null });

    await expect(useCase.execute(inputValido)).rejects.toMatchObject({ statusCode: 404 });
  });

  it('exige latitud y longitud juntas', async () => {
    const { useCase } = crearDependencias();

    await expect(
      useCase.execute({ ...inputValido, longitud: undefined }),
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  it('rechaza coordenadas fuera de rango', async () => {
    const { useCase } = crearDependencias();

    await expect(
      useCase.execute({ ...inputValido, latitud: 120 }),
    ).rejects.toMatchObject({ statusCode: 400 });
    await expect(
      useCase.execute({ ...inputValido, longitud: -200 }),
    ).rejects.toMatchObject({ statusCode: 400 });
  });
});
