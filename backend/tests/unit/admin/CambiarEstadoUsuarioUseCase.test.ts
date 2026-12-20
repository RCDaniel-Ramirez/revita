import { describe, expect, it, vi } from 'vitest';
import { IRefreshTokenRepository } from '../../../src/application/ports/IRefreshTokenRepository';
import { IUsuarioRepository } from '../../../src/application/ports/IUsuarioRepository';
import { CambiarEstadoUsuarioUseCase } from '../../../src/application/use-cases/admin/CambiarEstadoUsuarioUseCase';
import { Rol, Usuario, UsuarioProps } from '../../../src/domain/entities/Usuario';

const base: UsuarioProps = {
  id: '55555555-5555-4555-8555-555555555555',
  nombre: 'Gestor Dos',
  correo: 'gestor2@correo.com',
  telefono: '3002223344',
  passwordHash: 'hash',
  rol: 'GESTOR',
  barrioId: 3,
  saldoPuntos: 0,
  activo: true,
  aceptaDatos: true,
  fechaAceptacionDatos: new Date('2026-01-01T00:00:00Z'),
  fechaRegistro: new Date('2026-01-01T00:00:00Z'),
};

const crearUsuario = (overrides: Partial<UsuarioProps> = {}): Usuario =>
  Usuario.rehidratar({ ...base, ...overrides });

const crearDependencias = (usuario: Usuario | null) => {
  const usuarioRepo: IUsuarioRepository = {
    buscarPorCorreo: vi.fn(async () => null),
    buscarPorId: vi.fn(async () => usuario),
    existePorCorreo: vi.fn(async () => false),
    crear: vi.fn(),
    listar: vi.fn(async () => ({ items: [], total: 0, page: 1, limit: 20 })),
    actualizarPerfil: vi.fn(async () => {
      throw new Error('no usado en esta prueba');
    }),
    actualizarRol: vi.fn(async (_id: string, rol: Rol) => crearUsuario({ rol })),
    actualizarActivo: vi.fn(async (_id: string, activo: boolean) => crearUsuario({ activo })),
  };
  const refreshRepo: IRefreshTokenRepository = {
    crear: vi.fn(async () => undefined),
    buscarPorHash: vi.fn(async () => null),
    revocarPorHash: vi.fn(async () => undefined),
    revocarTodosDeUsuario: vi.fn(async () => undefined),
  };
  const useCase = new CambiarEstadoUsuarioUseCase(usuarioRepo, refreshRepo);
  return { usuarioRepo, refreshRepo, useCase };
};

describe('CambiarEstadoUsuarioUseCase (RF06)', () => {
  it('desactiva la cuenta y revoca todas sus sesiones', async () => {
    const { usuarioRepo, refreshRepo, useCase } = crearDependencias(crearUsuario());

    const resultado = await useCase.execute({
      usuarioId: base.id,
      activo: false,
      actorId: '99999999-9999-4999-8999-999999999999',
    });

    expect(resultado.activo).toBe(false);
    expect(usuarioRepo.actualizarActivo).toHaveBeenCalledWith(base.id, false);
    expect(refreshRepo.revocarTodosDeUsuario).toHaveBeenCalledWith(base.id);
  });

  it('reactiva la cuenta sin revocar sesiones', async () => {
    const { usuarioRepo, refreshRepo, useCase } = crearDependencias(
      crearUsuario({ activo: false }),
    );

    const resultado = await useCase.execute({
      usuarioId: base.id,
      activo: true,
      actorId: '99999999-9999-4999-8999-999999999999',
    });

    expect(resultado.activo).toBe(true);
    expect(usuarioRepo.actualizarActivo).toHaveBeenCalledWith(base.id, true);
    expect(refreshRepo.revocarTodosDeUsuario).not.toHaveBeenCalled();
  });

  it('impide que un administrador desactive su propia cuenta', async () => {
    const { usuarioRepo, refreshRepo, useCase } = crearDependencias(crearUsuario({ rol: 'ADMIN' }));

    await expect(
      useCase.execute({ usuarioId: base.id, activo: false, actorId: base.id }),
    ).rejects.toMatchObject({ statusCode: 400, message: 'No puede desactivar su propia cuenta.' });
    expect(usuarioRepo.actualizarActivo).not.toHaveBeenCalled();
    expect(refreshRepo.revocarTodosDeUsuario).not.toHaveBeenCalled();
  });

  it('devuelve 404 si el usuario no existe', async () => {
    const { useCase } = crearDependencias(null);

    await expect(
      useCase.execute({
        usuarioId: base.id,
        activo: false,
        actorId: '99999999-9999-4999-8999-999999999999',
      }),
    ).rejects.toMatchObject({ statusCode: 404 });
  });
});
