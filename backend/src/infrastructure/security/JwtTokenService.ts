import crypto from 'crypto';
import jwt, { SignOptions } from 'jsonwebtoken';
import { DomainError } from '../../domain/errors/DomainError';
import { Rol } from '../../domain/entities/Usuario';
import {
  AuthPayload,
  ITokenService,
  RefreshTokenEmitido,
} from '../../application/ports/ITokenService';

const DIA_MS = 24 * 60 * 60 * 1000;
const MIN_SECRETO_BYTES = 32;
const TTL_REFRESH_MAX_DIAS = 3650;

const ROLES_VALIDOS: ReadonlySet<Rol> = new Set<Rol>([
  'CIUDADANO',
  'GESTOR',
  'ADMIN',
]);

const esRolValido = (valor: unknown): valor is Rol =>
  typeof valor === 'string' && ROLES_VALIDOS.has(valor as Rol);

const validarSecreto = (valor: string | undefined): string => {
  if (!valor || valor.length === 0) {
    throw new Error('JWT_ACCESS_SECRET no está definida en el entorno.');
  }
  if (Buffer.byteLength(valor, 'utf8') < MIN_SECRETO_BYTES) {
    throw new Error(
      `JWT_ACCESS_SECRET debe tener al menos ${MIN_SECRETO_BYTES} bytes (256 bits) para HS256.`,
    );
  }
  return valor;
};

const validarTtlRefresh = (valor: string | undefined): number => {
  const dias = Number(valor ?? 7);
  if (!Number.isInteger(dias) || dias < 1 || dias > TTL_REFRESH_MAX_DIAS) {
    throw new Error(
      `JWT_REFRESH_TTL_DAYS debe ser un entero entre 1 y ${TTL_REFRESH_MAX_DIAS}.`,
    );
  }
  return dias;
};

/**
 * Adaptador JWT + refresh opaco del puerto ITokenService.
 *
 * Decisiones:
 *  - Access token JWT firmado, vida corta (15 min por defecto) y SIN estado (RNF04).
 *  - Algoritmo fijado a HS256 tanto al firmar como al verificar: evita ataques de
 *    confusión de algoritmo (p. ej. aceptar `none` o un algoritmo asimétrico).
 *  - Se exige un secreto de al menos 32 bytes (256 bits), el tamaño recomendado
 *    para HMAC-SHA256. Un secreto corto permitiría fuerza bruta offline.
 *  - Se valida que el rol del payload sea uno de los roles del dominio: un token
 *    firmado con un rol inventado no debe llegar a `authorizeRoles`.
 *  - Refresh token aleatorio de 48 bytes (hex) guardado solo como SHA-256 (RNF02/RF02):
 *    un volcado de la tabla refresh_tokens no permite suplantar sesiones.
 *  - Falla al arrancar si la configuración es insegura: mejor error temprano que
 *    tokens débiles en producción.
 */
export class JwtTokenService implements ITokenService {
  private readonly accessSecret: string;
  private readonly accessTtl: SignOptions['expiresIn'];
  private readonly refreshTtlDias: number;

  constructor() {
    this.accessSecret = validarSecreto(process.env.JWT_ACCESS_SECRET);
    this.accessTtl = (process.env.JWT_ACCESS_TTL ?? '15m') as SignOptions['expiresIn'];
    this.refreshTtlDias = validarTtlRefresh(process.env.JWT_REFRESH_TTL_DAYS);
  }

  firmarAccessToken(payload: AuthPayload): string {
    if (!esRolValido(payload.rol)) {
      throw new Error('El rol del token no es válido.');
    }
    return jwt.sign(payload, this.accessSecret, {
      algorithm: 'HS256',
      expiresIn: this.accessTtl,
    });
  }

  verificarAccessToken(token: string): AuthPayload {
    try {
      const decoded = jwt.verify(token, this.accessSecret, {
        algorithms: ['HS256'],
      });
      if (
        typeof decoded === 'string' ||
        typeof decoded.sub !== 'string' ||
        decoded.sub.length === 0 ||
        !esRolValido(decoded.rol)
      ) {
        throw new Error('Payload de token inválido.');
      }
      return { sub: decoded.sub, rol: decoded.rol };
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
