import { describe, expect, it, vi } from 'vitest';
import { IRefreshTokenRepository } from '../../src/application/ports/IRefreshTokenRepository';
import { ITokenService } from '../../src/application/ports/ITokenService';
import { LogoutUseCase } from '../../src/application/use-cases/auth/LogoutUseCase';

describe('LogoutUseCase (RF02)', () => {
  it('revoca el refresh token recibido usando su hash', async () => {
    const refreshRepo: IRefreshTokenRepository = {
      crear: vi.fn(async () => undefined),
      buscarPorHash: vi.fn(async () => null),
      revocarPorHash: vi.fn(async () => undefined),
      revocarTodosDeUsuario: vi.fn(async () => undefined),
    };
    const tokenService: ITokenService = {
      firmarAccessToken: vi.fn(() => 'no-usado'),
      verificarAccessToken: vi.fn(() => {
        throw new Error('no usado');
      }),
      generarRefreshToken: vi.fn(() => {
        throw new Error('no usado');
      }),
      hashRefreshToken: vi.fn((token: string) => `sha256(${token})`),
    };

    const useCase = new LogoutUseCase(refreshRepo, tokenService);
    await useCase.execute({ refreshToken: 'refresh-token-plano' });

    expect(tokenService.hashRefreshToken).toHaveBeenCalledWith('refresh-token-plano');
    expect(refreshRepo.revocarPorHash).toHaveBeenCalledWith('sha256(refresh-token-plano)');
  });

  it('es idempotente: no falla si el token no existe', async () => {
    const refreshRepo: IRefreshTokenRepository = {
      crear: vi.fn(async () => undefined),
      buscarPorHash: vi.fn(async () => null),
      revocarPorHash: vi.fn(async () => undefined),
      revocarTodosDeUsuario: vi.fn(async () => undefined),
    };
    const tokenService: ITokenService = {
      firmarAccessToken: vi.fn(() => 'no-usado'),
      verificarAccessToken: vi.fn(() => {
        throw new Error('no usado');
      }),
      generarRefreshToken: vi.fn(() => {
        throw new Error('no usado');
      }),
      hashRefreshToken: vi.fn(() => 'hash'),
    };

    const useCase = new LogoutUseCase(refreshRepo, tokenService);
    await expect(useCase.execute({ refreshToken: 'token-inexistente' })).resolves.toBeUndefined();
  });
});
