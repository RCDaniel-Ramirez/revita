/**
 * Interpreta TRUST_PROXY para `app.set('trust proxy', ...)`.
 *
 * Con Express detrás de un proxy inverso (Nginx, balanceador) hay que indicar
 * cuántos saltos confiar para que `req.ip` (y el rate limit) use la IP real del
 * cliente en `X-Forwarded-For`. Si no hay proxy, debe quedar en false para que
 * un cliente no pueda falsificar su IP con esa cabecera.
 *
 * Valores aceptados:
 *  - vacío / "false" / "0" -> false
 *  - "true" -> 1 (un proxy)
 *  - entero positivo -> número de saltos
 *  - otro texto -> se pasa tal cual a Express ("loopback", lista de IPs, etc.)
 */
export type ValorTrustProxy = boolean | number | string;

export const parsearTrustProxy = (valor: string | undefined): ValorTrustProxy => {
  if (!valor) return false;
  const limpio = valor.trim();
  const minusculas = limpio.toLowerCase();
  if (limpio === '' || minusculas === 'false' || limpio === '0') return false;
  if (minusculas === 'true') return 1;
  if (/^\d+$/.test(limpio)) return Number(limpio);
  return limpio;
};
