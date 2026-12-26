import { describe, expect, it, vi } from 'vitest';
import { IBarrioRepository } from '../../src/application/ports/IBarrioRepository';
import { IHasher } from '../../src/application/ports/IHasher';
import {
  CrearUsuarioData,
  IUsuarioRepository,
} from '../../src/application/ports/IUsuarioRepository';
import {
  RegistrarCiudadanoInput,
  RegistrarCiudadanoUseCase,
} from '../../src/application/use-cases/auth/RegistrarCiudadanoUseCase';
import { Usuario } from '../../src/domain/entities/Usuario';

const inputValido: RegistrarCiudadanoInput = {
  nombre: 'Ana Gómez',
  correo: 'Ana@Correo.COM',
  telefono: '3001234567',
  password: 'Clave1234',
  barrioId: 1,
  aceptaDatos: true,
};

/** Mocks de todos los puertos: ninguna prueba toca PostgreSQL ni bcrypt real (RNF11). */
const crearDependencias = () => {
  const usuarioRepo: IUsuarioRepository = {
    buscarPorCorreo: vi.fn(async () => null),
    buscarPorId: vi.fn(async () => null),
    existePorCorreo: vi.fn(async () => false),
    crear: vi.fn(async (data: CrearUsuarioData) =>
      Usuario.rehidratar({
        id: data.id,
        nombre: data.nombre,
        correo: data.correo,
        telefono: data.telefono,
        passwordHash: data.passwordHash,
        rol: data.rol,
        barrioId: data.barrioId,
        ciudad: data.ciudad,
        direccion: data.direccion,
        saldoPuntos: 0,
        activo: true,
        aceptaDatos: data.aceptaDatos,
        fechaAceptacionDatos: data.fechaAceptacionDatos,
        fechaRegistro: data.fechaRegistro,
      }),
    ),
    listar: vi.fn(async () => ({ items: [], total: 0, page: 1, limit: 20 })),
    actualizarPerfil: vi.fn(async () => {
      throw new Error('no usado en esta prueba');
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
    actualizarPerfilYRevocarSesiones: vi.fn(async () => {
      throw new Error('no usado en esta prueba');
    }),
  };
  const barrioRepo: IBarrioRepository = { existeActivo: vi.fn(async () => true) };
  const hasher: IHasher = {
    hash: vi.fn(async () => 'hash-seguro'),
    compare: vi.fn(async () => true),
  };
  return { usuarioRepo, barrioRepo, hasher };
};

describe('RegistrarCiudadanoUseCase (RF01, RNF01, RNF12)', () => {
  it('registra al ciudadano con rol CIUDADANO, saldo 0 y contraseña cifrada', async () => {
    const { usuarioRepo, barrioRepo, hasher } = crearDependencias();
    const useCase = new RegistrarCiudadanoUseCase(usuarioRepo, barrioRepo, hasher);

    const resultado = await useCase.execute(inputValido);

    expect(resultado.rol).toBe('CIUDADANO');
    expect(resultado.saldoPuntos).toBe(0);
    expect(resultado.correo).toBe('ana@correo.com');
    expect(resultado.activo).toBe(true);
    expect(resultado).not.toHaveProperty('passwordHash');

    expect(hasher.hash).toHaveBeenCalledWith('Clave1234');
    expect(usuarioRepo.crear).toHaveBeenCalledWith(
      expect.objectContaining({
        rol: 'CIUDADANO',
        passwordHash: 'hash-seguro',
        correo: 'ana@correo.com',
        aceptaDatos: true,
      }),
    );
  });

  it('rechaza el registro si no se acepta el tratamiento de datos (RNF12)', async () => {
    const { usuarioRepo, barrioRepo, hasher } = crearDependencias();
    const useCase = new RegistrarCiudadanoUseCase(usuarioRepo, barrioRepo, hasher);

    await expect(useCase.execute({ ...inputValido, aceptaDatos: false })).rejects.toMatchObject({
      statusCode: 400,
      message: expect.stringMatching(/tratamiento de datos/i),
    });
    expect(usuarioRepo.crear).not.toHaveBeenCalled();
  });

  it('rechaza un correo ya registrado con 409', async () => {
    const { usuarioRepo, barrioRepo, hasher } = crearDependencias();
    vi.mocked(usuarioRepo.existePorCorreo).mockResolvedValue(true);
    const useCase = new RegistrarCiudadanoUseCase(usuarioRepo, barrioRepo, hasher);

    await expect(useCase.execute(inputValido)).rejects.toMatchObject({
      statusCode: 409,
      message: 'El correo ya está registrado.',
    });
    expect(usuarioRepo.crear).not.toHaveBeenCalled();
  });

  it('rechaza un barrio inexistente o inactivo con 400', async () => {
    const { usuarioRepo, barrioRepo, hasher } = crearDependencias();
    vi.mocked(barrioRepo.existeActivo).mockResolvedValue(false);
    const useCase = new RegistrarCiudadanoUseCase(usuarioRepo, barrioRepo, hasher);

    await expect(useCase.execute(inputValido)).rejects.toMatchObject({
      statusCode: 400,
      message: 'El barrio seleccionado no existe o está inactivo.',
    });
    expect(usuarioRepo.crear).not.toHaveBeenCalled();
  });

  it('guarda ciudad y direccion opcionales normalizando espacios', async () => {
    const { usuarioRepo, barrioRepo, hasher } = crearDependencias();
    const useCase = new RegistrarCiudadanoUseCase(usuarioRepo, barrioRepo, hasher);

    const resultado = await useCase.execute({
      ...inputValido,
      ciudad: '  Bogotá  ',
      direccion: '  Calle 10 #5-20  ',
    });

    expect(resultado.ciudad).toBe('Bogotá');
    expect(resultado.direccion).toBe('Calle 10 #5-20');
    expect(usuarioRepo.crear).toHaveBeenCalledWith(
      expect.objectContaining({
        ciudad: 'Bogotá',
        direccion: 'Calle 10 #5-20',
      }),
    );
  });

  it('mantiene compatibilidad con clientes que solo envian barrioId', async () => {
    const { usuarioRepo, barrioRepo, hasher } = crearDependencias();
    const useCase = new RegistrarCiudadanoUseCase(usuarioRepo, barrioRepo, hasher);

    const resultado = await useCase.execute(inputValido);

    expect(resultado.ciudad).toBeNull();
    expect(resultado.direccion).toBeNull();
    expect(usuarioRepo.crear).toHaveBeenCalledWith(
      expect.objectContaining({ ciudad: null, direccion: null }),
    );
  });
});
