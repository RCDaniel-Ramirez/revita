import crypto from 'crypto';
import { normalizarCorreo, UsuarioPublico } from '../../../domain/entities/Usuario';
import { DomainError } from '../../../domain/errors/DomainError';
import { IHasher } from '../../ports/IHasher';
import { IRefreshTokenRepository } from '../../ports/IRefreshTokenRepository';
import { ITokenService } from '../../ports/ITokenService';
import { IUsuarioRepository } from '../../ports/IUsuarioRepository';

export interface LoginInput {
  correo: string;
  password: string;
}

export interface LoginOutput {
  accessToken: string;
  refreshToken: string;
  usuario: UsuarioPublico;
}

/**
 * RF02: inicio de sesión.
 *  - Mensaje genérico en credenciales erróneas para no revelar si el correo existe.
 *  - Emite Access Token corto (15 min) + Refresh Token opaco persistido hasheado.
 */
export class LoginUseCase {
  constructor(
    private readonly usuarioRepo: IUsuarioRepository,
    private readonly refreshRepo: IRefreshTokenRepository,
    private readonly hasher: IHasher,
    private readonly tokenService: ITokenService,
  ) {}

  async execute(input: LoginInput): Promise<LoginOutput> {
    const usuario = await this.usuarioRepo.buscarPorCorreo(normalizarCorreo(input.correo));

    if (!usuario) {
      throw new DomainError('Credenciales inválidas.', 401);
    }

    const passwordCorrecta = await this.hasher.compare(input.password, usuario.passwordHash);
    if (!passwordCorrecta) {
      throw new DomainError('Credenciales inválidas.', 401);
    }

    if (!usuario.estaActivo()) {
      throw new DomainError('La cuenta está desactivada. Contacte a un administrador.', 403);
    }

    const accessToken = this.tokenService.firmarAccessToken({
      sub: usuario.id,
      rol: usuario.rol,
    });

    const refresh = this.tokenService.generarRefreshToken();
    await this.refreshRepo.crear({
      id: crypto.randomUUID(),
      usuarioId: usuario.id,
      tokenHash: refresh.hash,
      expiraEn: refresh.expiraEn,
    });

    return {
      accessToken,
      refreshToken: refresh.token,
      usuario: usuario.aPublico(),
    };
  }
}
