import crypto from 'crypto';
import { DomainError } from '../../../domain/errors/DomainError';
import { IRefreshTokenRepository } from '../../ports/IRefreshTokenRepository';
import { ITokenService } from '../../ports/ITokenService';
import { IUsuarioRepository } from '../../ports/IUsuarioRepository';

export interface RefrescarTokenInput {
  refreshToken: string;
}

export interface RefrescarTokenOutput {
  accessToken: string;
  refreshToken: string;
}

/**
 * Renovación de sesión con rotación de Refresh Token (RNF04, RF02).
 *
 * Por qué rotar: si un refresh token es robado y reutilizado, el atacante y el
 * legítimo comparten el mismo token; al revocarlo en cada uso, un reuso deja de
 * ser válido y reduce la ventana de abuso. Además permite mantener access tokens
 * de solo 15 minutos, que son stateless (RNF04).
 */
export class RefrescarTokenUseCase {
  constructor(
    private readonly usuarioRepo: IUsuarioRepository,
    private readonly refreshRepo: IRefreshTokenRepository,
    private readonly tokenService: ITokenService,
  ) {}

  async execute(input: RefrescarTokenInput): Promise<RefrescarTokenOutput> {
    const hashActual = this.tokenService.hashRefreshToken(input.refreshToken);
    const guardado = await this.refreshRepo.buscarPorHash(hashActual);

    const expirado = guardado !== null && guardado.expiraEn.getTime() <= Date.now();
    if (!guardado || guardado.revocado || expirado) {
      throw new DomainError('Token de actualización inválido o expirado.', 401);
    }

    const usuario = await this.usuarioRepo.buscarPorId(guardado.usuarioId);
    if (!usuario || !usuario.estaActivo()) {
      throw new DomainError('Token de actualización inválido o expirado.', 401);
    }

    // Rotación: el token usado queda revocado y se emite uno nuevo.
    await this.refreshRepo.revocarPorHash(hashActual);

    const nuevoRefresh = this.tokenService.generarRefreshToken();
    await this.refreshRepo.crear({
      id: crypto.randomUUID(),
      usuarioId: usuario.id,
      tokenHash: nuevoRefresh.hash,
      expiraEn: nuevoRefresh.expiraEn,
    });

    const accessToken = this.tokenService.firmarAccessToken({
      sub: usuario.id,
      rol: usuario.rol,
    });

    return { accessToken, refreshToken: nuevoRefresh.token };
  }
}
