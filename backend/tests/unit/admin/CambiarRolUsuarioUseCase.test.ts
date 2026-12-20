import { describe, expect, it, vi } from 'vitest';
import { IRefreshTokenRepository } from '../../../src/application/ports/IRefreshTokenRepository';
import { IUsuarioRepository } from '../../../src/application/ports/IUsuarioRepository';
import { CambiarRolUsuarioUseCase } from '../../../src/application/use-cases/admin/CambiarRolUsuarioUseCase';
import { Rol, Usuario, UsuarioProps } from '../../../src/domain/entities/Usuario';

const base: UsuarioProps = {
  id: '44444444-4444-4444-8444-444444444444',
  nombre: 'Gestor Uno',
  correo: 'gestor@correo.com',
  telefono: '3001112233',
  passwordHash: 'hash',
  rol: 'GESTOR',
  barrioId: 2,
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
  const useCase = new CambiarRolUsuarioUseCase(usuarioRepo, refreshRepo);
  return { usuarioRepo, refreshRepo, useCase };
};

describe('CambiarRolUsuarioUseCase (RF06)', () => {
  it('cambia el rol y revoca las sesiones activas del usuario', async () => {
    const { usuarioRepo, refreshRepo, useCase } = crearDependencias(crearUsuario());

    const resultado = await useCase.execute({
      usuarioId: base.id,
      nuevoRol: 'ADMIN',
      actorId: '99999999-9999-4999-8999-999999999999',
    });

    expect(resultado.rol).toBe('ADMIN');
    expect(usuarioRepo.actualizarRol).toHaveBeenCalledWith(base.id, 'ADMIN');
    expect(refreshRepo.revocarTodosDeUsuario).toHaveBeenCalledWith(base.id);
  });

  it('impide que un administrador cambie su propio rol', async () => {
    const { usuarioRepo, refreshRepo, useCase } = crearDependencias(crearUsuario({ rol: 'ADMIN' }));

    await expect(
      useCase.execute({ usuarioId: base.id, nuevoRol: 'CIUDADANO', actorId: base.id }),
    ).rejects.toMatchObject({ statusCode: 400, message: 'No puede cambiar su propio rol.' });
    expect(usuarioRepo.actualizarRol).not.toHaveBeenCalled();
    expect(refreshRepo.revocarTodosDeUsuario).not.toHaveBeenCalled();
  });

  it('devuelve 404 si el usuario no existe', async () => {
    const { useCase } = crearDependencias(null);

    await expect(
      useCase.execute({
        usuarioId: base.id,
        nuevoRol: 'ADMIN',
        actorId: '99999999-9999-4999-8999-999999999999',
      }),
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  it('es idempotente si el rol no cambia: no actualiza ni revoca sesiones', async () => {
    const { usuarioRepo, refreshRepo, useCase } = crearDependencias(crearUsuario({ rol: 'GESTOR' }));

    const resultado = await useCase.execute({
      usuarioId: base.id,
      nuevoRol: 'GESTOR',
      actorId: '99999999-9999-4999-8999-999999999999',
    });

    expect(resultado.rol).toBe('GESTOR');
    expect(usuarioRepo.actualizarRol).not.toHaveBeenCalled();
    expect(refreshRepo.revocarTodosDeUsuario).not.toHaveBeenCalled();
  });
});
