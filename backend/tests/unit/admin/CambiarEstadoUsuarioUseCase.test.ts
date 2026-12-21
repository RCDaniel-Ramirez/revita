import { describe, expect, it, vi } from 'vitest';
import { IUsuarioRepository } from '../../../src/application/ports/IUsuarioRepository';
import { CambiarEstadoUsuarioUseCase } from '../../../src/application/use-cases/admin/CambiarEstadoUsuarioUseCase';
import { Usuario, UsuarioProps } from '../../../src/domain/entities/Usuario';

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
    actualizarRolYRevocarSesiones: vi.fn(async () => {
      throw new Error('no usado en esta prueba');
    }),
    actualizarActivoYRevocarSesiones: vi.fn(async (_id: string, activo: boolean) =>
      crearUsuario({ activo }),
    ),
    actualizarActivo: vi.fn(async (_id: string, activo: boolean) =>
      crearUsuario({ activo }),
    ),
    actualizarPerfilYRevocarSesiones: vi.fn(async () => {
      throw new Error('no usado en esta prueba');
    }),
  };
  const useCase = new CambiarEstadoUsuarioUseCase(usuarioRepo);
  return { usuarioRepo, useCase };
};

describe('CambiarEstadoUsuarioUseCase (RF06, H-05)', () => {
  it('desactiva la cuenta y revoca todas sus sesiones en una transacción', async () => {
    const { usuarioRepo, useCase } = crearDependencias(crearUsuario());

    const resultado = await useCase.execute({
      usuarioId: base.id,
      activo: false,
      actorId: '99999999-9999-4999-8999-999999999999',
    });

    expect(resultado.activo).toBe(false);
    expect(usuarioRepo.actualizarActivoYRevocarSesiones).toHaveBeenCalledWith(base.id, false);
    expect(usuarioRepo.actualizarActivo).not.toHaveBeenCalled();
  });

  it('reactiva la cuenta sin revocar sesiones', async () => {
    const { usuarioRepo, useCase } = crearDependencias(
      crearUsuario({ activo: false }),
    );

    const resultado = await useCase.execute({
      usuarioId: base.id,
      activo: true,
      actorId: '99999999-9999-4999-8999-999999999999',
    });

    expect(resultado.activo).toBe(true);
    expect(usuarioRepo.actualizarActivo).toHaveBeenCalledWith(base.id, true);
    expect(usuarioRepo.actualizarActivoYRevocarSesiones).not.toHaveBeenCalled();
  });

  it('impide que un administrador desactive su propia cuenta', async () => {
    const { usuarioRepo, useCase } = crearDependencias(crearUsuario({ rol: 'ADMIN' }));

    await expect(
      useCase.execute({ usuarioId: base.id, activo: false, actorId: base.id }),
    ).rejects.toMatchObject({ statusCode: 400, message: 'No puede desactivar su propia cuenta.' });
    expect(usuarioRepo.actualizarActivoYRevocarSesiones).not.toHaveBeenCalled();
    expect(usuarioRepo.actualizarActivo).not.toHaveBeenCalled();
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
