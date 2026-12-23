import { describe, expect, it, vi } from 'vitest';
import { IHasher } from '../../src/application/ports/IHasher';
import { IRefreshTokenRepository } from '../../src/application/ports/IRefreshTokenRepository';
import { ITokenService } from '../../src/application/ports/ITokenService';
import { IUsuarioRepository } from '../../src/application/ports/IUsuarioRepository';
import { LoginUseCase } from '../../src/application/use-cases/auth/LoginUseCase';
import { Usuario } from '../../src/domain/entities/Usuario';

const crearUsuario = (activo = true): Usuario =>
  Usuario.rehidratar({
    id: '11111111-1111-4111-8111-111111111111',
    nombre: 'Ana Gómez',
    correo: 'ana@correo.com',
    telefono: '3001234567',
    passwordHash: 'hash-guardado',
    rol: 'CIUDADANO',
    barrioId: 1,
    saldoPuntos: 40,
    activo,
    aceptaDatos: true,
    fechaAceptacionDatos: new Date('2026-01-01T00:00:00Z'),
    fechaRegistro: new Date('2026-01-01T00:00:00Z'),
  });

const crearDependencias = (usuario: Usuario | null) => {
  const usuarioRepo: IUsuarioRepository = {
    buscarPorCorreo: vi.fn(async () => usuario),
    buscarPorId: vi.fn(async () => usuario),
    existePorCorreo: vi.fn(async () => usuario !== null),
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
  const refreshRepo: IRefreshTokenRepository = {
    crear: vi.fn(async () => undefined),
    buscarPorHash: vi.fn(async () => null),
    revocarPorHash: vi.fn(async () => undefined),
    rotarAtomicamente: vi.fn(async () => true),
  };
  const hasher: IHasher = {
    hash: vi.fn(async () => 'nuevo-hash'),
    compare: vi.fn(async () => true),
  };
  const tokenService: ITokenService = {
    firmarAccessToken: vi.fn(() => 'access-token-firmado'),
    verificarAccessToken: vi.fn(() => {
      throw new Error('no usado en esta prueba');
    }),
    generarRefreshToken: vi.fn(() => ({
      token: 'refresh-token-plano',
      hash: 'refresh-token-hash',
      expiraEn: new Date('2027-01-01T00:00:00Z'),
    })),
    hashRefreshToken: vi.fn((token: string) => `sha256(${token})`),
  };
  const useCase = new LoginUseCase(usuarioRepo, refreshRepo, hasher, tokenService);
  return { usuarioRepo, refreshRepo, hasher, tokenService, useCase };
};

describe('LoginUseCase (RF02, RNF02, RNF04)', () => {
  it('devuelve tokens y guarda solo el hash del refresh token', async () => {
    const { refreshRepo, tokenService, useCase } = crearDependencias(crearUsuario());

    const resultado = await useCase.execute({ correo: 'ANA@correo.com', password: 'Clave1234' });

    expect(resultado.accessToken).toBe('access-token-firmado');
    expect(resultado.refreshToken).toBe('refresh-token-plano');
    expect(resultado.usuario.correo).toBe('ana@correo.com');
    expect(resultado.usuario).not.toHaveProperty('passwordHash');

    expect(tokenService.firmarAccessToken).toHaveBeenCalledWith({
      sub: '11111111-1111-4111-8111-111111111111',
      rol: 'CIUDADANO',
    });
    expect(refreshRepo.crear).toHaveBeenCalledWith(
      expect.objectContaining({
        usuarioId: '11111111-1111-4111-8111-111111111111',
        tokenHash: 'refresh-token-hash',
      }),
    );
    // El token en claro nunca se persiste.
    expect(vi.mocked(refreshRepo.crear).mock.calls[0]?.[0]).not.toHaveProperty(
      'token',
      'refresh-token-plano',
    );
  });

  it('rechaza con 401 y mensaje genérico si el correo no existe', async () => {
    const { hasher, refreshRepo, useCase } = crearDependencias(null);

    await expect(
      useCase.execute({ correo: 'nadie@correo.com', password: 'Clave1234' }),
    ).rejects.toMatchObject({ statusCode: 401, message: 'Credenciales inválidas.' });
    expect(refreshRepo.crear).not.toHaveBeenCalled();
    // Comparación señuelo contra un hash bcrypt real (coste 12) para no revelar por timing.
    expect(hasher.compare).toHaveBeenCalledTimes(1);
    expect(hasher.compare).toHaveBeenCalledWith(
      'Clave1234',
      expect.stringMatching(/^\$2[aby]\$12\$/),
    );
  });

  it('rechaza con 401 si la contraseña no coincide', async () => {
    const { hasher, refreshRepo, useCase } = crearDependencias(crearUsuario());
    vi.mocked(hasher.compare).mockResolvedValue(false);

    await expect(
      useCase.execute({ correo: 'ana@correo.com', password: 'Incorrecta1' }),
    ).rejects.toMatchObject({ statusCode: 401, message: 'Credenciales inválidas.' });
    expect(refreshRepo.crear).not.toHaveBeenCalled();
  });

  it('rechaza con 400 una contraseña de más de 72 bytes antes de consultar o comparar', async () => {
    const { usuarioRepo, hasher, refreshRepo, useCase } = crearDependencias(crearUsuario());

    await expect(
      useCase.execute({ correo: 'ana@correo.com', password: `a1${'😀'.repeat(18)}` }),
    ).rejects.toMatchObject({
      statusCode: 400,
      message: 'La contraseña no puede superar 72 bytes.',
    });
    expect(usuarioRepo.buscarPorCorreo).not.toHaveBeenCalled();
    expect(hasher.compare).not.toHaveBeenCalled();
    expect(refreshRepo.crear).not.toHaveBeenCalled();
  });

  it('rechaza con 403 una cuenta desactivada aunque la contraseña sea correcta', async () => {
    const { refreshRepo, useCase } = crearDependencias(crearUsuario(false));

    await expect(
      useCase.execute({ correo: 'ana@correo.com', password: 'Clave1234' }),
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(refreshRepo.crear).not.toHaveBeenCalled();
  });
});
