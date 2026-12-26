import { describe, expect, it, vi } from 'vitest';
import { IBarrioRepository } from '../../../src/application/ports/IBarrioRepository';
import { IHasher } from '../../../src/application/ports/IHasher';
import {
  ActualizarPerfilData,
  IUsuarioRepository,
} from '../../../src/application/ports/IUsuarioRepository';
import { ActualizarPerfilUseCase } from '../../../src/application/use-cases/auth/ActualizarPerfilUseCase';
import { Usuario, UsuarioProps } from '../../../src/domain/entities/Usuario';

const USUARIO_ID = '11111111-1111-4111-8111-111111111111';

const base: UsuarioProps = {
  id: USUARIO_ID,
  nombre: 'Ana Gómez',
  correo: 'ana@correo.com',
  telefono: '3001234567',
  passwordHash: 'hash-guardado',
  rol: 'CIUDADANO',
  barrioId: 1,
  ciudad: null,
  direccion: null,
  saldoPuntos: 40,
  activo: true,
  aceptaDatos: true,
  fechaAceptacionDatos: new Date('2026-01-01T00:00:00Z'),
  fechaRegistro: new Date('2026-01-01T00:00:00Z'),
};

const crearUsuario = (overrides: Partial<UsuarioProps> = {}): Usuario =>
  Usuario.rehidratar({ ...base, ...overrides });

const crearDependencias = (
  opciones: {
    usuario?: Usuario | null;
    barrioActivo?: boolean;
    passwordActualCorrecta?: boolean;
  } = {},
) => {
  const usuario =
    opciones.usuario === undefined ? crearUsuario() : opciones.usuario;
  const barrioActivo = opciones.barrioActivo ?? true;

  const usuarioRepo: IUsuarioRepository = {
    buscarPorCorreo: vi.fn(async () => null),
    buscarPorId: vi.fn(async () => usuario),
    existePorCorreo: vi.fn(async () => false),
    crear: vi.fn(),
    listar: vi.fn(async () => ({ items: [], total: 0, page: 1, limit: 20 })),
    actualizarPerfil: vi.fn(async (_id: string, data: ActualizarPerfilData) => {
      if (!usuario) throw new Error('no usado en esta prueba');
      return usuario.actualizarPerfil(data);
    }),
    actualizarRolYRevocarSesiones: vi.fn(async () => {
      throw new Error('no usado en esta prueba');
    }),
    actualizarActivoYRevocarSesiones: vi.fn(async () => {
      throw new Error('no usado en esta prueba');
    }),
    actualizarActivo: vi.fn(async () => {
      throw new Error('no usado en esta prueba');
    }),
    actualizarPerfilYRevocarSesiones: vi.fn(async (_id: string, data: ActualizarPerfilData) => {
      if (!usuario) throw new Error('no usado en esta prueba');
      return usuario.actualizarPerfil(data);
    }),
  };

  const barrioRepo: IBarrioRepository = {
    existeActivo: vi.fn(async () => barrioActivo),
  };

  const hasher: IHasher = {
    hash: vi.fn(async () => 'hash-nuevo'),
    compare: vi.fn(async () => opciones.passwordActualCorrecta ?? true),
  };

  const useCase = new ActualizarPerfilUseCase(usuarioRepo, barrioRepo, hasher);

  return { usuarioRepo, barrioRepo, hasher, useCase };
};

describe('ActualizarPerfilUseCase (RF04)', () => {
  it('actualiza nombre, teléfono y barrio normalizando los valores', async () => {
    const { usuarioRepo, barrioRepo, hasher, useCase } = crearDependencias();

    const resultado = await useCase.execute({
      usuarioId: USUARIO_ID,
      nombre: '  Ana María Gómez  ',
      telefono: ' 311 555-1234 ',
      barrioId: 3,
    });

    expect(barrioRepo.existeActivo).toHaveBeenCalledWith(3);
    expect(usuarioRepo.actualizarPerfil).toHaveBeenCalledWith(USUARIO_ID, {
      nombre: 'Ana María Gómez',
      telefono: '311 555-1234',
      barrioId: 3,
    });
    expect(hasher.compare).not.toHaveBeenCalled();
    expect(hasher.hash).not.toHaveBeenCalled();
    expect(usuarioRepo.actualizarPerfilYRevocarSesiones).not.toHaveBeenCalled();
    expect(resultado).toMatchObject({
      nombre: 'Ana María Gómez',
      telefono: '311 555-1234',
      barrioId: 3,
      correo: 'ana@correo.com',
      rol: 'CIUDADANO',
    });
    expect(resultado).not.toHaveProperty('passwordHash');
  });

  it('actualiza solo el campo enviado y conserva el resto', async () => {
    const { usuarioRepo, useCase } = crearDependencias();

    const resultado = await useCase.execute({
      usuarioId: USUARIO_ID,
      telefono: '3109998877',
    });

    expect(usuarioRepo.actualizarPerfil).toHaveBeenCalledWith(USUARIO_ID, {
      telefono: '3109998877',
    });
    expect(resultado.nombre).toBe('Ana Gómez');
    expect(resultado.barrioId).toBe(1);
  });

  it('actualiza ciudad y direccion opcionales normalizando espacios', async () => {
    const { usuarioRepo, useCase } = crearDependencias();

    const resultado = await useCase.execute({
      usuarioId: USUARIO_ID,
      ciudad: '  Cali  ',
      direccion: '  Calle 5 #1-2  ',
    });

    expect(usuarioRepo.actualizarPerfil).toHaveBeenCalledWith(USUARIO_ID, {
      ciudad: 'Cali',
      direccion: 'Calle 5 #1-2',
    });
    expect(resultado.ciudad).toBe('Cali');
    expect(resultado.direccion).toBe('Calle 5 #1-2');
  });

  it('permite limpiar ciudad y direccion enviando cadenas vacías', async () => {
    const { usuarioRepo, useCase } = crearDependencias();

    await useCase.execute({
      usuarioId: USUARIO_ID,
      ciudad: '   ',
      direccion: '',
    });

    expect(usuarioRepo.actualizarPerfil).toHaveBeenCalledWith(USUARIO_ID, {
      ciudad: null,
      direccion: null,
    });
  });

  it('rechaza con 400 si no se envía ningún campo editable', async () => {
    const { usuarioRepo, useCase } = crearDependencias();

    await expect(
      useCase.execute({ usuarioId: USUARIO_ID }),
    ).rejects.toMatchObject({
      statusCode: 400,
      message: 'Debe indicar al menos un campo para actualizar el perfil.',
    });
    expect(usuarioRepo.buscarPorId).not.toHaveBeenCalled();
    expect(usuarioRepo.actualizarPerfil).not.toHaveBeenCalled();
  });

  it('rechaza con 404 si el usuario no existe o está desactivado', async () => {
    for (const usuario of [null, crearUsuario({ activo: false })]) {
      const { usuarioRepo, useCase } = crearDependencias({ usuario });

      await expect(
        useCase.execute({ usuarioId: USUARIO_ID, nombre: 'Otro Nombre' }),
      ).rejects.toMatchObject({
        statusCode: 404,
        message: 'Usuario no encontrado.',
      });
      expect(usuarioRepo.actualizarPerfil).not.toHaveBeenCalled();
    }
  });

  it('rechaza con 400 un barrio inactivo o inexistente', async () => {
    const { usuarioRepo, useCase } = crearDependencias({ barrioActivo: false });

    await expect(
      useCase.execute({ usuarioId: USUARIO_ID, barrioId: 99 }),
    ).rejects.toMatchObject({
      statusCode: 400,
      message: 'El barrio seleccionado no existe o está inactivo.',
    });
    expect(usuarioRepo.actualizarPerfil).not.toHaveBeenCalled();
  });

  it('exige la contraseña actual para cambiarla', async () => {
    const { hasher, usuarioRepo, useCase } = crearDependencias();

    await expect(
      useCase.execute({
        usuarioId: USUARIO_ID,
        passwordNueva: 'NuevaClave123',
      }),
    ).rejects.toMatchObject({
      statusCode: 400,
      message: 'Debe indicar la contraseña actual para cambiarla.',
    });
    expect(hasher.compare).not.toHaveBeenCalled();
    expect(usuarioRepo.actualizarPerfil).not.toHaveBeenCalled();
  });

  it('exige la nueva contraseña si se envía la actual', async () => {
    const { hasher, usuarioRepo, useCase } = crearDependencias();

    await expect(
      useCase.execute({
        usuarioId: USUARIO_ID,
        passwordActual: 'Clave1234',
      }),
    ).rejects.toMatchObject({
      statusCode: 400,
      message: 'Debe indicar la nueva contraseña.',
    });
    expect(hasher.compare).not.toHaveBeenCalled();
    expect(usuarioRepo.actualizarPerfil).not.toHaveBeenCalled();
  });

  it('rechaza con 400 si la contraseña actual no coincide', async () => {
    const { hasher, usuarioRepo, useCase } = crearDependencias({
      passwordActualCorrecta: false,
    });

    await expect(
      useCase.execute({
        usuarioId: USUARIO_ID,
        passwordActual: 'Incorrecta1',
        passwordNueva: 'NuevaClave123',
      }),
    ).rejects.toMatchObject({
      statusCode: 400,
      message: 'La contraseña actual no es correcta.',
    });
    expect(hasher.compare).toHaveBeenCalledWith(
      'Incorrecta1',
      'hash-guardado',
    );
    expect(hasher.hash).not.toHaveBeenCalled();
    expect(usuarioRepo.actualizarPerfil).not.toHaveBeenCalled();
    expect(usuarioRepo.actualizarPerfilYRevocarSesiones).not.toHaveBeenCalled();
  });

  it('cambia la contraseña y guarda el hash revocando sesiones en una transacción', async () => {
    const { hasher, usuarioRepo, useCase } = crearDependencias();

    const resultado = await useCase.execute({
      usuarioId: USUARIO_ID,
      passwordActual: 'Clave1234',
      passwordNueva: 'NuevaClave123',
    });

    expect(hasher.compare).toHaveBeenCalledWith('Clave1234', 'hash-guardado');
    expect(hasher.hash).toHaveBeenCalledWith('NuevaClave123');
    expect(usuarioRepo.actualizarPerfilYRevocarSesiones).toHaveBeenCalledWith(
      USUARIO_ID,
      { passwordHash: 'hash-nuevo' },
    );
    expect(usuarioRepo.actualizarPerfil).not.toHaveBeenCalled();
    expect(resultado).not.toHaveProperty('passwordHash');
  });

  it('valida los invariantes de la entidad al actualizar', async () => {
    const { usuarioRepo, useCase } = crearDependencias();

    await expect(
      useCase.execute({ usuarioId: USUARIO_ID, nombre: 'x' }),
    ).rejects.toMatchObject({
      statusCode: 400,
      message: 'El nombre debe tener al menos 2 caracteres.',
    });
    expect(usuarioRepo.actualizarPerfil).not.toHaveBeenCalled();
  });
});
