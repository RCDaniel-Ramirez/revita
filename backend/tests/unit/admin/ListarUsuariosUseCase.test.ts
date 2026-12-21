import { describe, expect, it, vi } from 'vitest';
import { IUsuarioRepository } from '../../../src/application/ports/IUsuarioRepository';
import { ListarUsuariosUseCase } from '../../../src/application/use-cases/admin/ListarUsuariosUseCase';
import { Usuario } from '../../../src/domain/entities/Usuario';

const crearUsuario = (): Usuario =>
  Usuario.rehidratar({
    id: '11111111-1111-4111-8111-111111111111',
    nombre: 'Ana Gómez',
    correo: 'ana@correo.com',
    telefono: '3001234567',
    passwordHash: 'hash-secreto',
    rol: 'CIUDADANO',
    barrioId: 1,
    saldoPuntos: 40,
    activo: true,
    aceptaDatos: true,
    fechaAceptacionDatos: new Date('2026-01-01T00:00:00Z'),
    fechaRegistro: new Date('2026-01-01T00:00:00Z'),
  });

const crearRepo = (): IUsuarioRepository => ({
  buscarPorCorreo: vi.fn(async () => null),
  buscarPorId: vi.fn(async () => null),
  existePorCorreo: vi.fn(async () => false),
  crear: vi.fn(),
  listar: vi.fn(async () => ({
    items: [crearUsuario()],
    total: 1,
    page: 1,
    limit: 20,
  })),
  actualizarPerfil: vi.fn(async () => {
    throw new Error('no usado');
  }),
  actualizarRolYRevocarSesiones: vi.fn(async () => {
    throw new Error('no usado');
  }),
  actualizarActivoYRevocarSesiones: vi.fn(async () => {
    throw new Error('no usado');
  }),
  actualizarActivo: vi.fn(async () => {
    throw new Error('no usado');
  }),
  actualizarPerfilYRevocarSesiones: vi.fn(async () => {
    throw new Error('no usado');
  }),
});

describe('ListarUsuariosUseCase (RF06)', () => {
  it('pasa filtros y paginación al repositorio y devuelve perfiles públicos', async () => {
    const repo = crearRepo();
    const useCase = new ListarUsuariosUseCase(repo);

    const resultado = await useCase.execute({
      rol: 'CIUDADANO',
      activo: true,
      page: 2,
      limit: 10,
    });

    expect(repo.listar).toHaveBeenCalledWith(
      { rol: 'CIUDADANO', activo: true },
      { page: 2, limit: 10 },
    );
    expect(resultado.items).toHaveLength(1);
    expect(resultado.items[0]).not.toHaveProperty('passwordHash');
    expect(resultado.total).toBe(1);
  });

  it('acota la paginación a valores válidos y máximo 100', async () => {
    const repo = crearRepo();
    const useCase = new ListarUsuariosUseCase(repo);

    const resultado = await useCase.execute({ page: -1, limit: 500 });

    expect(repo.listar).toHaveBeenCalledWith(
      { rol: undefined, activo: undefined },
      { page: 1, limit: 100 },
    );
    expect(resultado.page).toBe(1);
    expect(resultado.limit).toBe(100);
  });

  it('usa page 1 y limit 20 si los valores no son enteros válidos', async () => {
    const repo = crearRepo();
    const useCase = new ListarUsuariosUseCase(repo);

    const resultado = await useCase.execute({ page: 0, limit: 0 });

    expect(repo.listar).toHaveBeenCalledWith(
      { rol: undefined, activo: undefined },
      { page: 1, limit: 20 },
    );
    expect(resultado.limit).toBe(20);
  });
});
