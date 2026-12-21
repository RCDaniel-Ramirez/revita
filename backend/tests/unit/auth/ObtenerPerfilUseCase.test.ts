import { describe, expect, it, vi } from 'vitest';
import { IUsuarioRepository } from '../../../src/application/ports/IUsuarioRepository';
import { ObtenerPerfilUseCase } from '../../../src/application/use-cases/auth/ObtenerPerfilUseCase';
import { Usuario } from '../../../src/domain/entities/Usuario';

const crearUsuario = (activo = true): Usuario =>
  Usuario.rehidratar({
    id: '11111111-1111-4111-8111-111111111111',
    nombre: 'Ana Gómez',
    correo: 'ana@correo.com',
    telefono: '3001234567',
    passwordHash: 'hash-secreto',
    rol: 'CIUDADANO',
    barrioId: 1,
    saldoPuntos: 40,
    activo,
    aceptaDatos: true,
    fechaAceptacionDatos: new Date('2026-01-01T00:00:00Z'),
    fechaRegistro: new Date('2026-01-01T00:00:00Z'),
  });

const crearRepo = (usuario: Usuario | null): IUsuarioRepository => ({
  buscarPorCorreo: vi.fn(async () => null),
  buscarPorId: vi.fn(async () => usuario),
  existePorCorreo: vi.fn(async () => false),
  crear: vi.fn(),
  listar: vi.fn(async () => ({ items: [], total: 0, page: 1, limit: 20 })),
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

describe('ObtenerPerfilUseCase (RF04)', () => {
  it('devuelve el perfil público sin passwordHash', async () => {
    const useCase = new ObtenerPerfilUseCase(crearRepo(crearUsuario()));

    const perfil = await useCase.execute({
      usuarioId: '11111111-1111-4111-8111-111111111111',
    });

    expect(perfil).toMatchObject({
      id: '11111111-1111-4111-8111-111111111111',
      correo: 'ana@correo.com',
      rol: 'CIUDADANO',
    });
    expect(perfil).not.toHaveProperty('passwordHash');
  });

  it('rechaza con 404 si el usuario no existe', async () => {
    const useCase = new ObtenerPerfilUseCase(crearRepo(null));

    await expect(
      useCase.execute({ usuarioId: '11111111-1111-4111-8111-111111111111' }),
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  it('rechaza con 404 si el usuario está desactivado', async () => {
    const useCase = new ObtenerPerfilUseCase(crearRepo(crearUsuario(false)));

    await expect(
      useCase.execute({ usuarioId: '11111111-1111-4111-8111-111111111111' }),
    ).rejects.toMatchObject({ statusCode: 404 });
  });
});
