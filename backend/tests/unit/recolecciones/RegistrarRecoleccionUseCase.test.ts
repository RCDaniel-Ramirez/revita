import { describe, expect, it, vi } from 'vitest';
import {
  IRecoleccionRepository,
  RegistrarRecoleccionInput,
} from '../../../src/application/ports/IRecoleccionRepository';
import { RegistrarRecoleccionUseCase } from '../../../src/application/use-cases/recolecciones/RegistrarRecoleccionUseCase';
import { IUsuarioRepository } from '../../../src/application/ports/IUsuarioRepository';
import { Usuario, UsuarioProps } from '../../../src/domain/entities/Usuario';

const GESTOR_ID = '44444444-4444-4444-8444-444444444444';
const REPORTE_ID = '88888888-8888-4888-8888-888888888888';

const gestorBase: UsuarioProps = {
  id: GESTOR_ID,
  nombre: 'Gestor Uno',
  correo: 'gestor@correo.com',
  telefono: '3101234567',
  passwordHash: 'hash',
  rol: 'GESTOR',
  barrioId: 1,
  saldoPuntos: 0,
  activo: true,
  aceptaDatos: true,
  fechaAceptacionDatos: new Date('2026-01-01T00:00:00Z'),
  fechaRegistro: new Date('2026-01-01T00:00:00Z'),
};

const crearGestor = (overrides: Partial<UsuarioProps> = {}): Usuario =>
  Usuario.rehidratar({ ...gestorBase, ...overrides });

const crearDependencias = (gestor: Usuario | null = crearGestor()) => {
  const usuarioRepo: IUsuarioRepository = {
    buscarPorCorreo: vi.fn(async () => null),
    buscarPorId: vi.fn(async () => gestor),
    existePorCorreo: vi.fn(async () => false),
    crear: vi.fn(),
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
  const recoleccionRepo: IRecoleccionRepository = {
    ejecutarRecoleccionAtomica: vi.fn(async () => ({
      recoleccionId: '99999999-9999-4999-8999-999999999999',
      puntosGenerados: 30,
    })),
  };
  return {
    usuarioRepo,
    recoleccionRepo,
    useCase: new RegistrarRecoleccionUseCase(usuarioRepo, recoleccionRepo),
  };
};

const inputValido: RegistrarRecoleccionInput = {
  reporteId: REPORTE_ID,
  gestorId: GESTOR_ID,
  pesoKg: 2.5,
};

describe('RegistrarRecoleccionUseCase (RF13, RF14)', () => {
  it('delega en el repositorio atómico con el gestor validado', async () => {
    const { recoleccionRepo, useCase } = crearDependencias();

    const resultado = await useCase.execute(inputValido);

    expect(resultado.puntosGenerados).toBe(30);
    expect(recoleccionRepo.ejecutarRecoleccionAtomica).toHaveBeenCalledWith({
      reporteId: REPORTE_ID,
      gestorId: GESTOR_ID,
      pesoKg: 2.5,
    });
  });

  it('rechaza con 404 a un gestor inexistente', async () => {
    const { recoleccionRepo, useCase } = crearDependencias(null);

    await expect(useCase.execute(inputValido)).rejects.toMatchObject({
      statusCode: 404,
    });
    expect(recoleccionRepo.ejecutarRecoleccionAtomica).not.toHaveBeenCalled();
  });

  it('rechaza con 403 a un gestor desactivado', async () => {
    const { recoleccionRepo, useCase } = crearDependencias(
      crearGestor({ activo: false }),
    );

    await expect(useCase.execute(inputValido)).rejects.toMatchObject({
      statusCode: 403,
      message: 'La cuenta del gestor está desactivada.',
    });
    expect(recoleccionRepo.ejecutarRecoleccionAtomica).not.toHaveBeenCalled();
  });

  it('rechaza con 403 a quien ya no tiene rol GESTOR', async () => {
    const { recoleccionRepo, useCase } = crearDependencias(
      crearGestor({ rol: 'CIUDADANO' }),
    );

    await expect(useCase.execute(inputValido)).rejects.toMatchObject({
      statusCode: 403,
      message: 'Solo un gestor puede registrar recolecciones.',
    });
    expect(recoleccionRepo.ejecutarRecoleccionAtomica).not.toHaveBeenCalled();
  });

  it.each([0, -1, 10000.01, Number.NaN, Number.POSITIVE_INFINITY])(
    'rechaza un peso inválido: %s',
    async (pesoKg) => {
      const { recoleccionRepo, useCase } = crearDependencias();

      await expect(
        useCase.execute({ ...inputValido, pesoKg }),
      ).rejects.toMatchObject({ statusCode: 400 });
      expect(recoleccionRepo.ejecutarRecoleccionAtomica).not.toHaveBeenCalled();
    },
  );

  it('rechaza un peso con más de dos decimales', async () => {
    const { recoleccionRepo, useCase } = crearDependencias();

    await expect(
      useCase.execute({ ...inputValido, pesoKg: 1.005 }),
    ).rejects.toMatchObject({
      statusCode: 400,
      message: 'El peso admite como máximo dos decimales.',
    });
    expect(recoleccionRepo.ejecutarRecoleccionAtomica).not.toHaveBeenCalled();
  });

  it('acepta el límite superior de 10000 kg', async () => {
    const { recoleccionRepo, useCase } = crearDependencias();

    await useCase.execute({ ...inputValido, pesoKg: 10000 });

    expect(recoleccionRepo.ejecutarRecoleccionAtomica).toHaveBeenCalledWith(
      expect.objectContaining({ pesoKg: 10000 }),
    );
  });
});
