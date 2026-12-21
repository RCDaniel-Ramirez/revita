import { Prisma, PrismaClient } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';
import { PrismaUsuarioRepository } from '../../../src/infrastructure/database/PrismaUsuarioRepository';

const datosUsuario = {
  id: '11111111-1111-4111-8111-111111111111',
  nombre: 'Ana Gómez',
  correo: 'ana@correo.com',
  telefono: '3001234567',
  passwordHash: 'hash',
  rol: 'CIUDADANO' as const,
  barrioId: 1,
  aceptaDatos: true,
  fechaAceptacionDatos: new Date('2026-01-01T00:00:00Z'),
  fechaRegistro: new Date('2026-01-01T00:00:00Z'),
};

describe('PrismaUsuarioRepository.crear (P2002)', () => {
  it('traduce la violación de correo único (P2002) a DomainError 409', async () => {
    const errorDuplicado = new Prisma.PrismaClientKnownRequestError(
      'Unique constraint failed',
      { code: 'P2002', clientVersion: '5.20.0' },
    );
    const prisma = {
      usuario: { create: vi.fn(async () => Promise.reject(errorDuplicado)) },
    } as unknown as PrismaClient;
    const repo = new PrismaUsuarioRepository(prisma);

    await expect(repo.crear(datosUsuario)).rejects.toMatchObject({
      statusCode: 409,
      message: 'El correo ya está registrado.',
    });
  });

  it('relanza otros errores de Prisma sin convertirlos en 409', async () => {
    const errorConexion = new Error('BD caída');
    const prisma = {
      usuario: { create: vi.fn(async () => Promise.reject(errorConexion)) },
    } as unknown as PrismaClient;
    const repo = new PrismaUsuarioRepository(prisma);

    await expect(repo.crear(datosUsuario)).rejects.toBe(errorConexion);
  });
});
