import { describe, expect, it, vi } from 'vitest';
import { IBarrioRepository } from '../../../src/application/ports/IBarrioRepository';
import { IHasher } from '../../../src/application/ports/IHasher';
import {
  CrearUsuarioData,
  IUsuarioRepository,
} from '../../../src/application/ports/IUsuarioRepository';
import {
  CrearUsuarioInternoInput,
  CrearUsuarioInternoUseCase,
} from '../../../src/application/use-cases/admin/CrearUsuarioInternoUseCase';
import { RolInterno, Usuario } from '../../../src/domain/entities/Usuario';

const inputValido: CrearUsuarioInternoInput = {
  nombre: 'Gestor Uno',
  correo: 'Gestor@Correo.COM',
  telefono: '3001112233',
  password: 'Clave1234',
  rol: 'GESTOR',
  barrioId: 2,
};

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
    hash: vi.fn(async () => 'hash-interno'),
    compare: vi.fn(async () => true),
  };
  return { usuarioRepo, barrioRepo, hasher };
};

describe('CrearUsuarioInternoUseCase (RF05)', () => {
  it('crea un GESTOR con contraseña cifrada y sin saldo de puntos', async () => {
    const { usuarioRepo, barrioRepo, hasher } = crearDependencias();
    const useCase = new CrearUsuarioInternoUseCase(usuarioRepo, barrioRepo, hasher);

    const resultado = await useCase.execute(inputValido);

    expect(resultado.rol).toBe('GESTOR');
    expect(resultado.correo).toBe('gestor@correo.com');
    expect(resultado.saldoPuntos).toBe(0);
    expect(resultado).not.toHaveProperty('passwordHash');
    expect(hasher.hash).toHaveBeenCalledWith('Clave1234');
    expect(usuarioRepo.crear).toHaveBeenCalledWith(
      expect.objectContaining({
        rol: 'GESTOR',
        passwordHash: 'hash-interno',
        correo: 'gestor@correo.com',
      }),
    );
  });

  it('rechaza un correo ya registrado con 409', async () => {
    const { usuarioRepo, barrioRepo, hasher } = crearDependencias();
    vi.mocked(usuarioRepo.existePorCorreo).mockResolvedValue(true);
    const useCase = new CrearUsuarioInternoUseCase(usuarioRepo, barrioRepo, hasher);

    await expect(useCase.execute(inputValido)).rejects.toMatchObject({ statusCode: 409 });
    expect(usuarioRepo.crear).not.toHaveBeenCalled();
  });

  it('rechaza un barrio inexistente o inactivo con 400', async () => {
    const { usuarioRepo, barrioRepo, hasher } = crearDependencias();
    vi.mocked(barrioRepo.existeActivo).mockResolvedValue(false);
    const useCase = new CrearUsuarioInternoUseCase(usuarioRepo, barrioRepo, hasher);

    await expect(useCase.execute(inputValido)).rejects.toMatchObject({ statusCode: 400 });
    expect(usuarioRepo.crear).not.toHaveBeenCalled();
  });

  it('rechaza crear CIUDADANO por esta vía aunque el cliente lo fuerce', async () => {
    const { usuarioRepo, barrioRepo, hasher } = crearDependencias();
    const useCase = new CrearUsuarioInternoUseCase(usuarioRepo, barrioRepo, hasher);

    const inputForzado = {
      ...inputValido,
      rol: 'CIUDADANO' as unknown as RolInterno,
    };

    await expect(useCase.execute(inputForzado)).rejects.toMatchObject({
      statusCode: 400,
      message: expect.stringMatching(/GESTOR o ADMIN/),
    });
    expect(usuarioRepo.crear).not.toHaveBeenCalled();
  });
});
