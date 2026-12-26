import { UsuarioPublico } from '../../../domain/entities/Usuario';
import { DomainError } from '../../../domain/errors/DomainError';
import { IBarrioRepository } from '../../ports/IBarrioRepository';
import { IHasher } from '../../ports/IHasher';
import {
  ActualizarPerfilData,
  IUsuarioRepository,
} from '../../ports/IUsuarioRepository';

export interface ActualizarPerfilInput {
  usuarioId: string;
  nombre?: string;
  telefono?: string;
  barrioId?: number;
  ciudad?: string;
  direccion?: string;
  passwordActual?: string;
  passwordNueva?: string;
}

/**
 * RF04: edición del perfil propio.
 *
 * Reglas:
 *  - El correo y el rol no se pueden cambiar por esta vía.
 *  - El barrio debe existir y estar activo (misma regla que el registro).
 *  - Para cambiar la contraseña se exige la actual; al cambiarla se revocan
 *    los refresh tokens en la misma transacción (H-05) para cerrar las demás
 *    sesiones sin riesgo de dejar el cambio aplicado sin revocar.
 */
export class ActualizarPerfilUseCase {
  constructor(
    private readonly usuarioRepo: IUsuarioRepository,
    private readonly barrioRepo: IBarrioRepository,
    private readonly hasher: IHasher,
  ) {}

  async execute(input: ActualizarPerfilInput): Promise<UsuarioPublico> {
    const tienePasswordActual = input.passwordActual !== undefined;
    const tienePasswordNueva = input.passwordNueva !== undefined;

    if (tienePasswordActual !== tienePasswordNueva) {
      throw new DomainError(
        tienePasswordNueva
          ? 'Debe indicar la contraseña actual para cambiarla.'
          : 'Debe indicar la nueva contraseña.',
        400,
      );
    }

    const cambiaPassword = tienePasswordNueva;
    const tieneAlgunCambio =
      input.nombre !== undefined ||
      input.telefono !== undefined ||
      input.barrioId !== undefined ||
      input.ciudad !== undefined ||
      input.direccion !== undefined ||
      cambiaPassword;

    if (!tieneAlgunCambio) {
      throw new DomainError(
        'Debe indicar al menos un campo para actualizar el perfil.',
        400,
      );
    }

    const usuario = await this.usuarioRepo.buscarPorId(input.usuarioId);
    if (!usuario || !usuario.estaActivo()) {
      throw new DomainError('Usuario no encontrado.', 404);
    }

    let passwordHash: string | undefined;
    if (cambiaPassword) {
      const passwordActual = input.passwordActual ?? '';
      const coincide = await this.hasher.compare(
        passwordActual,
        usuario.passwordHash,
      );
      if (!coincide) {
        throw new DomainError('La contraseña actual no es correcta.', 400);
      }
      passwordHash = await this.hasher.hash(input.passwordNueva ?? '');
    }

    if (
      input.barrioId !== undefined &&
      !(await this.barrioRepo.existeActivo(input.barrioId))
    ) {
      throw new DomainError(
        'El barrio seleccionado no existe o está inactivo.',
        400,
      );
    }

    // La entidad valida y normaliza nombre, teléfono y barrio.
    const actualizado = usuario.actualizarPerfil({
      nombre: input.nombre,
      telefono: input.telefono,
      barrioId: input.barrioId,
      ciudad: input.ciudad,
      direccion: input.direccion,
      passwordHash,
    });

    const cambios: ActualizarPerfilData = {};
    if (input.nombre !== undefined) cambios.nombre = actualizado.nombre;
    if (input.telefono !== undefined) cambios.telefono = actualizado.telefono;
    if (input.barrioId !== undefined) cambios.barrioId = input.barrioId;
    if (input.ciudad !== undefined) cambios.ciudad = actualizado.ciudad;
    if (input.direccion !== undefined) cambios.direccion = actualizado.direccion;
    if (passwordHash !== undefined) cambios.passwordHash = passwordHash;

    const guardado =
      passwordHash === undefined
        ? await this.usuarioRepo.actualizarPerfil(usuario.id, cambios)
        : await this.usuarioRepo.actualizarPerfilYRevocarSesiones(usuario.id, cambios);

    return guardado.aPublico();
  }
}
