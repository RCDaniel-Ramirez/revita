import { IRefreshTokenRepository } from '../../ports/IRefreshTokenRepository';
import { ITokenService } from '../../ports/ITokenService';

export interface LogoutInput {
  refreshToken: string;
}

/**
 * RF02: cierre de sesión. El access token es stateless y expira solo (15 min);
 * lo que se revoca aquí es el refresh token para que no pueda renovarse.
 * Es idempotente: cerrar sesión dos veces no es un error.
 */
export class LogoutUseCase {
  constructor(
    private readonly refreshRepo: IRefreshTokenRepository,
    private readonly tokenService: ITokenService,
  ) {}

  async execute(input: LogoutInput): Promise<void> {
    const hash = this.tokenService.hashRefreshToken(input.refreshToken);
    await this.refreshRepo.revocarPorHash(hash);
  }
}
