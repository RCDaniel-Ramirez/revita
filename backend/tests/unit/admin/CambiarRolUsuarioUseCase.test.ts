import { describe, expect, it, vi } from 'vitest';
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
    actualizarRolYRevocarSesiones: vi.fn(async (_id: string, rol: Rol) =>
      crearUsuario({ rol }),
    ),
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
  const useCase = new CambiarRolUsuarioUseCase(usuarioRepo);
  return { usuarioRepo, useCase };
};

describe('CambiarRolUsuarioUseCase (RF06, H-05)', () => {
  it('cambia el rol y revoca las sesiones en una operación atómica', async () => {
    const { usuarioRepo, useCase } = crearDependencias(crearUsuario());

    const resultado = await useCase.execute({
      usuarioId: base.id,
      nuevoRol: 'ADMIN',
      actorId: '99999999-9999-4999-8999-999999999999',
    });

    expect(resultado.rol).toBe('ADMIN');
    expect(usuarioRepo.actualizarRolYRevocarSesiones).toHaveBeenCalledWith(base.id, 'ADMIN');
  });

  it('impide que un administrador cambie su propio rol', async () => {
    const { usuarioRepo, useCase } = crearDependencias(crearUsuario({ rol: 'ADMIN' }));

    await expect(
      useCase.execute({ usuarioId: base.id, nuevoRol: 'CIUDADANO', actorId: base.id }),
    ).rejects.toMatchObject({ statusCode: 400, message: 'No puede cambiar su propio rol.' });
    expect(usuarioRepo.actualizarRolYRevocarSesiones).not.toHaveBeenCalled();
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
    const { usuarioRepo, useCase } = crearDependencias(crearUsuario({ rol: 'GESTOR' }));

    const resultado = await useCase.execute({
      usuarioId: base.id,
      nuevoRol: 'GESTOR',
      actorId: '99999999-9999-4999-8999-999999999999',
    });

    expect(resultado.rol).toBe('GESTOR');
    expect(usuarioRepo.actualizarRolYRevocarSesiones).not.toHaveBeenCalled();
  });
});
