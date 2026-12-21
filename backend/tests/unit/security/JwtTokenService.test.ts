import { beforeAll, describe, expect, it } from 'vitest';

process.env.JWT_ACCESS_SECRET = 'secreto-de-prueba-para-access-token-1234567890';
process.env.JWT_ACCESS_TTL = '15m';
process.env.JWT_REFRESH_TTL_DAYS = '7';

type JwtModule = typeof import('../../../src/infrastructure/security/JwtTokenService');
let JwtTokenService: JwtModule['JwtTokenService'];

beforeAll(async () => {
  const modulo = await import('../../../src/infrastructure/security/JwtTokenService');
  JwtTokenService = modulo.JwtTokenService;
});

describe('JwtTokenService (RNF02, RNF04)', () => {
  it('firma y verifica un access token con sub y rol', () => {
    const service = new JwtTokenService();
    const token = service.firmarAccessToken({
      sub: '11111111-1111-4111-8111-111111111111',
      rol: 'ADMIN',
    });

    expect(service.verificarAccessToken(token)).toEqual({
      sub: '11111111-1111-4111-8111-111111111111',
      rol: 'ADMIN',
    });
  });

  it('rechaza con DomainError 401 un token manipulado o inválido', () => {
    const service = new JwtTokenService();
    const token = service.firmarAccessToken({
      sub: '11111111-1111-4111-8111-111111111111',
      rol: 'CIUDADANO',
    });

    expect(() => service.verificarAccessToken(`${token}x`)).toThrowError(
      'Token de acceso inválido o expirado.',
    );
    expect(() => service.verificarAccessToken('no-es-un-jwt')).toThrowError(
      'Token de acceso inválido o expirado.',
    );
  });

  it('genera refresh tokens opacos y hashea de forma determinista con SHA-256', () => {
    const service = new JwtTokenService();
    const primero = service.generarRefreshToken();
    const segundo = service.generarRefreshToken();

    expect(primero.token).not.toBe(segundo.token);
    expect(primero.token).toMatch(/^[0-9a-f]{96}$/);
    expect(primero.hash).toBe(service.hashRefreshToken(primero.token));
    expect(primero.hash).not.toBe(primero.token);
    expect(primero.expiraEn.getTime()).toBeGreaterThan(Date.now());
  });
});
