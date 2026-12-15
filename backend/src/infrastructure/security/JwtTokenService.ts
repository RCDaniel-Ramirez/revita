import crypto from 'crypto';
import jwt, { SignOptions } from 'jsonwebtoken';
import { DomainError } from '../../domain/errors/DomainError';
import {
  AuthPayload,
  ITokenService,
  RefreshTokenEmitido,
} from '../../application/ports/ITokenService';

const DIA_MS = 24 * 60 * 60 * 1000;

/**
 * Adaptador JWT + refresh opaco del puerto ITokenService.
 *
 * Decisiones:
 *  - Access token JWT firmado, vida corta (15 min por defecto) y SIN estado (RNF04).
 *  - Refresh token aleatorio de 48 bytes (hex) guardado solo como SHA-256 (RNF02/RF02):
 *    un volcado de la tabla refresh_tokens no permite suplantar sesiones.
 *  - Falla al arrancar si falta el secreto: mejor error temprano que tokens inseguros.
 */
export class JwtTokenService implements ITokenService {
  private readonly accessSecret: string;
  private readonly accessTtl: SignOptions['expiresIn'];
  private readonly refreshTtlDias: number;

  constructor() {
    const secret = process.env.JWT_ACCESS_SECRET;
    if (!secret) {
      throw new Error('JWT_ACCESS_SECRET no está definida en el entorno.');
    }
    this.accessSecret = secret;
    this.accessTtl = (process.env.JWT_ACCESS_TTL ?? '15m') as SignOptions['expiresIn'];
    this.refreshTtlDias = Number(process.env.JWT_REFRESH_TTL_DAYS ?? 7);
  }

  firmarAccessToken(payload: AuthPayload): string {
    return jwt.sign(payload, this.accessSecret, { expiresIn: this.accessTtl });
  }

  verificarAccessToken(token: string): AuthPayload {
    try {
      const decoded = jwt.verify(token, this.accessSecret);
      if (typeof decoded === 'string' || typeof decoded.sub !== 'string') {
        throw new Error('Payload de token inválido.');
      }
      return { sub: decoded.sub, rol: decoded.rol as AuthPayload['rol'] };
    } catch {
      throw new DomainError('Token de acceso inválido o expirado.', 401);
    }
  }

  generarRefreshToken(): RefreshTokenEmitido {
    const token = crypto.randomBytes(48).toString('hex');
    return {
      token,
      hash: this.hashRefreshToken(token),
      expiraEn: new Date(Date.now() + this.refreshTtlDias * DIA_MS),
    };
  }

  hashRefreshToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }
}
