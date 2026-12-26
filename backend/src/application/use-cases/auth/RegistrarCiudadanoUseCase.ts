import crypto from 'crypto';
import { normalizarCorreo, Usuario, UsuarioPublico } from '../../../domain/entities/Usuario';
import { DomainError } from '../../../domain/errors/DomainError';
import { IBarrioRepository } from '../../ports/IBarrioRepository';
import { IHasher } from '../../ports/IHasher';
import { IUsuarioRepository } from '../../ports/IUsuarioRepository';

export interface RegistrarCiudadanoInput {
  nombre: string;
  correo: string;
  telefono: string;
  password: string;
  barrioId: number;
  ciudad?: string;
  direccion?: string;
  aceptaDatos: boolean;
}

/**
 * RF01: registro público de ciudadanos.
 *  - Asigna rol CIUDADANO siempre (lo garantiza la entidad, no el cliente).
 *  - Guarda la clave con hash (RNF01) vía puerto IHasher.
 *  - Exige y registra la aceptación de tratamiento de datos (RNF12, Ley 1581/2012).
 *  - Crea saldo 0 y fecha de registro.
 */
export class RegistrarCiudadanoUseCase {
  constructor(
    private readonly usuarioRepo: IUsuarioRepository,
    private readonly barrioRepo: IBarrioRepository,
    private readonly hasher: IHasher,
  ) {}

  async execute(input: RegistrarCiudadanoInput): Promise<UsuarioPublico> {
    if (input.aceptaDatos !== true) {
      throw new DomainError(
        'Debe aceptar el tratamiento de datos personales para registrarse.',
        400,
      );
    }

    const correo = normalizarCorreo(input.correo);

    if (await this.usuarioRepo.existePorCorreo(correo)) {
      throw new DomainError('El correo ya está registrado.', 409);
    }

    if (!(await this.barrioRepo.existeActivo(input.barrioId))) {
      throw new DomainError('El barrio seleccionado no existe o está inactivo.', 400);
    }

    const passwordHash = await this.hasher.hash(input.password);
    const ahora = new Date();

    const usuario = Usuario.crearCiudadano({
      id: crypto.randomUUID(),
      nombre: input.nombre,
      correo,
      telefono: input.telefono,
      passwordHash,
      barrioId: input.barrioId,
      ciudad: input.ciudad,
      direccion: input.direccion,
      fechaRegistro: ahora,
    });

    const creado = await this.usuarioRepo.crear({
      id: usuario.id,
      nombre: usuario.nombre,
      correo: usuario.correo,
      telefono: usuario.telefono,
      passwordHash: usuario.passwordHash,
      rol: usuario.rol,
      barrioId: usuario.barrioId,
      ciudad: usuario.ciudad,
      direccion: usuario.direccion,
      aceptaDatos: usuario.aceptaDatos,
      fechaAceptacionDatos: usuario.fechaAceptacionDatos,
      fechaRegistro: usuario.fechaRegistro,
    });

    return creado.aPublico();
  }
}
