import { Rol } from '../../domain/entities/Usuario';

export interface AuthPayload {
  sub: string;
  rol: Rol;
}

export interface RefreshTokenEmitido {
  /** Valor opaco que se entrega al cliente. Nunca se guarda en claro en la BD. */
  token: string;
  /** SHA-256 del token: es lo que se persiste para poder revocarlo (RF02). */
  hash: string;
  expiraEn: Date;
}

/**
 * Puerto: emisión y verificación de tokens (RNF02, RNF04).
 *
 * Por qué separar "generar" de "persistir": el caso de uso decide cuándo guardar
 * o revocar el refresh token en su repositorio; este servicio solo criptografía.
 * Así se puede cambiar JWT u otro esquema sin tocar los casos de uso.
 */
export interface ITokenService {
  firmarAccessToken(payload: AuthPayload): string;
  verificarAccessToken(token: string): AuthPayload;
  generarRefreshToken(): RefreshTokenEmitido;
  hashRefreshToken(token: string): string;
}
