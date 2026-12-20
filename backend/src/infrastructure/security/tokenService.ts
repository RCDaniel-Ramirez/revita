import { JwtTokenService } from './JwtTokenService';

/**
 * Instancia compartida del servicio de tokens.
 *
 * La usan el composition root (login/refresh/logout) y el middleware de
 * autenticación, para que ambos verifiquen con exactamente la misma
 * configuración sin duplicar la lectura del secreto ni el algoritmo.
 */
export const tokenService = new JwtTokenService();
