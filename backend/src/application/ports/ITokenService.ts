/** Roles del sistema, definidos en la capa de aplicación para no acoplarla a Prisma. */
export type Rol = 'CIUDADANO' | 'GESTOR' | 'ADMIN';

export interface AuthPayload {
  sub: string;
  rol: Rol;
}

/**
 * Puerto: emisión y verificación de tokens (RNF02, RNF04).
 * Permite sustituir JWT por otra estrategia sin tocar los casos de uso.
 * Los refresh tokens se persisten revocados/rotados en base de datos (RF02).
 */
export interface ITokenService {
  signAccessToken(payload: AuthPayload): string;
  verifyAccessToken(token: string): AuthPayload;
  issueRefreshToken(usuarioId: string): Promise<string>;
  rotateRefreshToken(oldToken: string): Promise<string>;
  revokeRefreshToken(token: string): Promise<void>;
}
