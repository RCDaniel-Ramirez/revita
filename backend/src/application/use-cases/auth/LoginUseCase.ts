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

const MAX_PASSWORD_BYTES = 72;

/**
 * Hash bcrypt señuelo (coste 12, igual que BcryptHasher). Se compara contra él
 * cuando el correo no existe para que el tiempo de respuesta sea similar al de
 * una contraseña incorrecta y no permita enumerar cuentas por timing.
 */
const HASH_SEÑUELO = '$2a$12$A/Oek7oR9d.UUjTwNts7N.QGyFX58qza5bpm3.Ec5Gm7P9kiGQE7O';

/**
 * RF02: inicio de sesión.
 *  - Mensaje genérico en credenciales erróneas para no revelar si el correo existe.
 *  - Comparación señuelo cuando el correo no existe para mitigar ataques de timing.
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
    // bcrypt ignora en silencio lo que exceda 72 bytes: se rechaza antes de
    // comparar para que dos contraseñas con el mismo prefijo no sean equivalentes.
    if (Buffer.byteLength(input.password, 'utf8') > MAX_PASSWORD_BYTES) {
      throw new DomainError('La contraseña no puede superar 72 bytes.', 400);
    }

    const usuario = await this.usuarioRepo.buscarPorCorreo(normalizarCorreo(input.correo));

    if (!usuario) {
      await this.hasher.compare(input.password, HASH_SEÑUELO);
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
