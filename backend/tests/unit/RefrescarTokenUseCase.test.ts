import { describe, expect, it, vi } from 'vitest';
import { IRefreshTokenRepository } from '../../src/application/ports/IRefreshTokenRepository';
import { ITokenService } from '../../src/application/ports/ITokenService';
import { IUsuarioRepository } from '../../src/application/ports/IUsuarioRepository';
import { RefrescarTokenUseCase } from '../../src/application/use-cases/auth/RefrescarTokenUseCase';
import { Usuario } from '../../src/domain/entities/Usuario';

const TOKEN_VIEJO = 'refresh-token-viejo';
const HASH_VIEJO = 'sha256(refresh-token-viejo)';

const crearUsuario = (activo = true): Usuario =>
  Usuario.rehidratar({
    id: '22222222-2222-4222-8222-222222222222',
    nombre: 'Carlos Ruiz',
    correo: 'carlos@correo.com',
    telefono: '3101234567',
    passwordHash: 'hash',
    rol: 'GESTOR',
    barrioId: 2,
    saldoPuntos: 0,
    activo,
    aceptaDatos: true,
    fechaAceptacionDatos: new Date('2026-01-01T00:00:00Z'),
    fechaRegistro: new Date('2026-01-01T00:00:00Z'),
  });

const crearDependencias = (
  guardado: {
    id: string;
    usuarioId: string;
    tokenHash: string;
    expiraEn: Date;
    revocado: boolean;
  } | null,
  rotado = true,
) => {
  const usuarioRepo: IUsuarioRepository = {
    buscarPorCorreo: vi.fn(async () => null),
    buscarPorId: vi.fn(async () => crearUsuario()),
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
  const refreshRepo: IRefreshTokenRepository = {
    crear: vi.fn(async () => undefined),
    buscarPorHash: vi.fn(async () => guardado),
    revocarPorHash: vi.fn(async () => undefined),
    rotarAtomicamente: vi.fn(async () => rotado),
  };
  const tokenService: ITokenService = {
    firmarAccessToken: vi.fn(() => 'access-token-nuevo'),
    verificarAccessToken: vi.fn(() => {
      throw new Error('no usado en esta prueba');
    }),
    generarRefreshToken: vi.fn(() => ({
      token: 'refresh-token-nuevo',
      hash: 'hash-nuevo',
      expiraEn: new Date('2027-01-01T00:00:00Z'),
    })),
    hashRefreshToken: vi.fn((token: string) => `sha256(${token})`),
  };
  const useCase = new RefrescarTokenUseCase(usuarioRepo, refreshRepo, tokenService);
  return { usuarioRepo, refreshRepo, tokenService, useCase };
};

const guardadoValido = () => ({
  id: '33333333-3333-4333-8333-333333333333',
  usuarioId: '22222222-2222-4222-8222-222222222222',
  tokenHash: HASH_VIEJO,
  expiraEn: new Date(Date.now() + 60_000),
  revocado: false,
});

describe('RefrescarTokenUseCase (RF02, RNF04, H-01)', () => {
  it('rota el refresh token de forma atómica: revoca el usado y persiste el nuevo', async () => {
    const { refreshRepo, tokenService, useCase } = crearDependencias(guardadoValido());

    const resultado = await useCase.execute({ refreshToken: TOKEN_VIEJO });

    expect(resultado).toEqual({
      accessToken: 'access-token-nuevo',
      refreshToken: 'refresh-token-nuevo',
    });
    expect(refreshRepo.rotarAtomicamente).toHaveBeenCalledWith(HASH_VIEJO, {
      id: expect.any(String),
      usuarioId: '22222222-2222-4222-8222-222222222222',
      tokenHash: 'hash-nuevo',
      expiraEn: new Date('2027-01-01T00:00:00Z'),
    });
    expect(refreshRepo.revocarPorHash).not.toHaveBeenCalled();
    expect(refreshRepo.crear).not.toHaveBeenCalled();
    expect(tokenService.firmarAccessToken).toHaveBeenCalledWith({
      sub: '22222222-2222-4222-8222-222222222222',
      rol: 'GESTOR',
    });
  });

  it('rechaza con 401 y no firma access token si otra petición ganó la carrera', async () => {
    const { refreshRepo, tokenService, useCase } = crearDependencias(
      guardadoValido(),
      false,
    );

    await expect(useCase.execute({ refreshToken: TOKEN_VIEJO })).rejects.toMatchObject({
      statusCode: 401,
      message: 'Token de actualización inválido o expirado.',
    });
    expect(refreshRepo.rotarAtomicamente).toHaveBeenCalledTimes(1);
    expect(tokenService.firmarAccessToken).not.toHaveBeenCalled();
  });

  it('rechaza con 401 un refresh token revocado', async () => {
    const { refreshRepo, useCase } = crearDependencias({
      ...guardadoValido(),
      revocado: true,
    });

    await expect(useCase.execute({ refreshToken: TOKEN_VIEJO })).rejects.toMatchObject({
      statusCode: 401,
    });
    expect(refreshRepo.rotarAtomicamente).not.toHaveBeenCalled();
  });

  it('rechaza con 401 un refresh token expirado', async () => {
    const { refreshRepo, useCase } = crearDependencias({
      ...guardadoValido(),
      expiraEn: new Date(Date.now() - 1_000),
    });

    await expect(useCase.execute({ refreshToken: TOKEN_VIEJO })).rejects.toMatchObject({
      statusCode: 401,
    });
    expect(refreshRepo.rotarAtomicamente).not.toHaveBeenCalled();
  });

  it('rechaza con 401 un refresh token inexistente', async () => {
    const { refreshRepo, useCase } = crearDependencias(null);

    await expect(useCase.execute({ refreshToken: TOKEN_VIEJO })).rejects.toMatchObject({
      statusCode: 401,
    });
    expect(refreshRepo.rotarAtomicamente).not.toHaveBeenCalled();
  });

  it('rechaza con 401 si el usuario dueño del token está desactivado', async () => {
    const { usuarioRepo, refreshRepo, useCase } = crearDependencias(guardadoValido());
    vi.mocked(usuarioRepo.buscarPorId).mockResolvedValue(crearUsuario(false));

    await expect(useCase.execute({ refreshToken: TOKEN_VIEJO })).rejects.toMatchObject({
      statusCode: 401,
    });
    expect(refreshRepo.rotarAtomicamente).not.toHaveBeenCalled();
  });
});
