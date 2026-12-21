import jwt from 'jsonwebtoken';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';

const SECRETO = 'secreto-de-prueba-para-access-token-1234567890';
process.env.JWT_ACCESS_SECRET = SECRETO;
process.env.JWT_ACCESS_TTL = '15m';
process.env.JWT_REFRESH_TTL_DAYS = '7';

type JwtModule = typeof import('../../../src/infrastructure/security/JwtTokenService');
let JwtTokenService: JwtModule['JwtTokenService'];

beforeAll(async () => {
  const modulo = await import('../../../src/infrastructure/security/JwtTokenService');
  JwtTokenService = modulo.JwtTokenService;
});

afterEach(() => {
  process.env.JWT_ACCESS_SECRET = SECRETO;
  process.env.JWT_ACCESS_TTL = '15m';
  process.env.JWT_REFRESH_TTL_DAYS = '7';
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

  it('rechaza secretos de menos de 32 bytes al construirse', () => {
    process.env.JWT_ACCESS_SECRET = 'secreto-corto';
    expect(() => new JwtTokenService()).toThrow(/al menos 32 bytes/);

    delete process.env.JWT_ACCESS_SECRET;
    expect(() => new JwtTokenService()).toThrow(/no está definida/);
  });

  it('rechaza JWT_REFRESH_TTL_DAYS inválido al construirse', () => {
    for (const valor of ['0', '-1', '1.5', 'abc', '99999', '']) {
      process.env.JWT_REFRESH_TTL_DAYS = valor;
      expect(() => new JwtTokenService()).toThrow(/JWT_REFRESH_TTL_DAYS/);
    }
  });

  it('fija HS256 al firmar y rechaza tokens firmados con otro algoritmo', () => {
    const service = new JwtTokenService();
    const token = service.firmarAccessToken({
      sub: '11111111-1111-4111-8111-111111111111',
      rol: 'CIUDADANO',
    });
    const cabecera = JSON.parse(
      Buffer.from(token.split('.')[0] ?? '', 'base64url').toString('utf8'),
    ) as { alg: string };
    expect(cabecera.alg).toBe('HS256');

    const tokenHs384 = jwt.sign(
      { sub: '11111111-1111-4111-8111-111111111111', rol: 'ADMIN' },
      SECRETO,
      { algorithm: 'HS384', expiresIn: '15m' },
    );
    expect(() => service.verificarAccessToken(tokenHs384)).toThrowError(
      'Token de acceso inválido o expirado.',
    );

    const tokenSinAlgoritmo = jwt.sign(
      { sub: '11111111-1111-4111-8111-111111111111', rol: 'ADMIN' },
      '',
      { algorithm: 'none' },
    );
    expect(() => service.verificarAccessToken(tokenSinAlgoritmo)).toThrowError(
      'Token de acceso inválido o expirado.',
    );
  });

  it('rechaza tokens con un rol que no pertenece al dominio', () => {
    const service = new JwtTokenService();
    const tokenRolInvalido = jwt.sign(
      { sub: '11111111-1111-4111-8111-111111111111', rol: 'SUPERADMIN' },
      SECRETO,
      { algorithm: 'HS256', expiresIn: '15m' },
    );
    const tokenSinRol = jwt.sign(
      { sub: '11111111-1111-4111-8111-111111111111' },
      SECRETO,
      { algorithm: 'HS256', expiresIn: '15m' },
    );

    expect(() => service.verificarAccessToken(tokenRolInvalido)).toThrowError(
      'Token de acceso inválido o expirado.',
    );
    expect(() => service.verificarAccessToken(tokenSinRol)).toThrowError(
      'Token de acceso inválido o expirado.',
    );
    expect(() =>
      service.firmarAccessToken({
        sub: '11111111-1111-4111-8111-111111111111',
        rol: 'SUPERADMIN' as unknown as 'ADMIN',
      }),
    ).toThrow(/rol/);
  });
});
