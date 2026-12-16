export interface RefreshTokenGuardado {
  id: string;
  usuarioId: string;
  tokenHash: string;
  expiraEn: Date;
  revocado: boolean;
}

export interface CrearRefreshTokenData {
  id: string;
  usuarioId: string;
  tokenHash: string;
  expiraEn: Date;
}

/**
 * Puerto de refresh tokens revocables (RF02).
 * El token en claro nunca viaja a la BD: solo su hash SHA-256.
 */
export interface IRefreshTokenRepository {
  crear(data: CrearRefreshTokenData): Promise<void>;
  buscarPorHash(tokenHash: string): Promise<RefreshTokenGuardado | null>;
  revocarPorHash(tokenHash: string): Promise<void>;
  /** Revoca todas las sesiones de un usuario (RF06: desactivar o cambiar rol). */
  revocarTodosDeUsuario(usuarioId: string): Promise<void>;
}
