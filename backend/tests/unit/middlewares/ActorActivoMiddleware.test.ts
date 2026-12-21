import { NextFunction, Request, Response } from 'express';
import { describe, expect, it, vi } from 'vitest';
import { IUsuarioRepository } from '../../../src/application/ports/IUsuarioRepository';
import { Usuario } from '../../../src/domain/entities/Usuario';
import { crearRevalidarActorActivo } from '../../../src/presentation/middlewares/actorActivo.middleware';

const crearUsuario = (overrides: { activo?: boolean; rol?: 'ADMIN' | 'GESTOR' } = {}) =>
  Usuario.rehidratar({
    id: '77777777-7777-4777-8777-777777777777',
    nombre: 'Admin Uno',
    correo: 'admin@correo.com',
    telefono: '3001234567',
    passwordHash: 'hash',
    rol: overrides.rol ?? 'ADMIN',
    barrioId: 1,
    saldoPuntos: 0,
    activo: overrides.activo ?? true,
    aceptaDatos: true,
    fechaAceptacionDatos: new Date('2026-01-01T00:00:00Z'),
    fechaRegistro: new Date('2026-01-01T00:00:00Z'),
  });

const crearRepo = (usuario: Usuario | null): IUsuarioRepository => ({
  buscarPorCorreo: vi.fn(async () => null),
  buscarPorId: vi.fn(async () => usuario),
  existePorCorreo: vi.fn(async () => false),
  crear: vi.fn(),
  listar: vi.fn(async () => ({ items: [], total: 0, page: 1, limit: 20 })),
  actualizarPerfil: vi.fn(async () => {
    throw new Error('no usado');
  }),
  actualizarRolYRevocarSesiones: vi.fn(async () => {
    throw new Error('no usado');
  }),
  actualizarActivoYRevocarSesiones: vi.fn(async () => {
    throw new Error('no usado');
  }),
  actualizarActivo: vi.fn(async () => {
    throw new Error('no usado');
  }),
  actualizarPerfilYRevocarSesiones: vi.fn(async () => {
    throw new Error('no usado');
  }),
});

const ejecutar = async (
  usuario: Usuario | null,
  user: { sub: string; rol: 'ADMIN' | 'GESTOR' } | null = {
    sub: '77777777-7777-4777-8777-777777777777',
    rol: 'ADMIN',
  },
) => {
  const repo = crearRepo(usuario);
  const middleware = crearRevalidarActorActivo(repo);
  const status = vi.fn();
  const json = vi.fn();
  const res = { status, json } as unknown as Response;
  status.mockReturnValue(res);
  const next = vi.fn() as NextFunction;
  const req = { user: user ?? undefined } as Request;

  await middleware(req, res, next);
  return { repo, status, json, next };
};

describe('crearRevalidarActorActivo (H-02)', () => {
  it('llama a next si el usuario sigue activo y con el mismo rol', async () => {
    const { status, next } = await ejecutar(crearUsuario());

    expect(next).toHaveBeenCalledTimes(1);
    expect(status).not.toHaveBeenCalled();
  });

  it('responde 401 si no hay actor autenticado', async () => {
    const { status, json, next } = await ejecutar(crearUsuario(), null);

    expect(status).toHaveBeenCalledWith(401);
    expect(json).toHaveBeenCalledWith({ error: 'Token de acceso requerido.' });
    expect(next).not.toHaveBeenCalled();
  });

  it('responde 403 si el administrador fue desactivado', async () => {
    const { status, next } = await ejecutar(crearUsuario({ activo: false }));

    expect(status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  it('responde 403 si el usuario ya no existe', async () => {
    const { status, next } = await ejecutar(null);

    expect(status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  it('responde 403 si el rol en BD cambió respecto al token', async () => {
    const { status, next } = await ejecutar(crearUsuario({ rol: 'GESTOR' }));

    expect(status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  it('delega el error inesperado del repositorio en next(error)', async () => {
    const repo = crearRepo(crearUsuario());
    const fallo = new Error('BD caída');
    vi.mocked(repo.buscarPorId).mockRejectedValue(fallo);
    const middleware = crearRevalidarActorActivo(repo);
    const status = vi.fn();
    const res = { status, json: vi.fn() } as unknown as Response;
    const next = vi.fn() as NextFunction;

    await middleware(
      { user: { sub: '77777777-7777-4777-8777-777777777777', rol: 'ADMIN' } } as Request,
      res,
      next,
    );

    expect(next).toHaveBeenCalledWith(fallo);
  });
});
