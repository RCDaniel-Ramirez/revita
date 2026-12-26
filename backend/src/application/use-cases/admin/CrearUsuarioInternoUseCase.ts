import crypto from 'crypto';
import {
  RolInterno,
  normalizarCorreo,
  Usuario,
  UsuarioPublico,
} from '../../../domain/entities/Usuario';
import { DomainError } from '../../../domain/errors/DomainError';
import { IBarrioRepository } from '../../ports/IBarrioRepository';
import { IHasher } from '../../ports/IHasher';
import { IUsuarioRepository } from '../../ports/IUsuarioRepository';

export interface CrearUsuarioInternoInput {
  nombre: string;
  correo: string;
  telefono: string;
  password: string;
  rol: RolInterno;
  barrioId?: number | null;
  ciudad?: string;
  direccion?: string;
}

/**
 * RF05: solo un administrador crea cuentas con rol GESTOR o ADMIN.
 *
 * La autorización (que el solicitante sea ADMIN) se aplica en el middleware RBAC
 * de la ruta; este caso de uso garantiza la regla de negocio: nunca CIUDADANO
 * y nunca permite escoger el rol desde el registro público.
 */
export class CrearUsuarioInternoUseCase {
  constructor(
    private readonly usuarioRepo: IUsuarioRepository,
    private readonly barrioRepo: IBarrioRepository,
    private readonly hasher: IHasher,
  ) {}

  async execute(input: CrearUsuarioInternoInput): Promise<UsuarioPublico> {
    const correo = normalizarCorreo(input.correo);

    if (await this.usuarioRepo.existePorCorreo(correo)) {
      throw new DomainError('El correo ya está registrado.', 409);
    }

    if (input.barrioId != null && !(await this.barrioRepo.existeActivo(input.barrioId))) {
      throw new DomainError('El barrio seleccionado no existe o está inactivo.', 400);
    }

    const passwordHash = await this.hasher.hash(input.password);

    const usuario = Usuario.crearInterno({
      id: crypto.randomUUID(),
      nombre: input.nombre,
      correo,
      telefono: input.telefono,
      passwordHash,
      rol: input.rol,
      barrioId: input.barrioId ?? null,
      ciudad: input.ciudad,
      direccion: input.direccion,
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
