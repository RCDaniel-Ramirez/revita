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
  /**
   * Rotación atómica (RF02, RNF04, H-01): revoca el token usado solo si sigue
   * vigente y sin revocar, y persiste el nuevo en la misma transacción.
   * Devuelve false si otro proceso ya lo consumió (condición de carrera) o si
   * el token expiró; en ese caso no se crea nada.
   */
  rotarAtomicamente(
    hashActual: string,
    nuevo: CrearRefreshTokenData,
  ): Promise<boolean>;
}
