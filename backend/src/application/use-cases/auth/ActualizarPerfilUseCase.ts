import { UsuarioPublico } from '../../../domain/entities/Usuario';
import { DomainError } from '../../../domain/errors/DomainError';
import { IBarrioRepository } from '../../ports/IBarrioRepository';
import { IHasher } from '../../ports/IHasher';
import { IRefreshTokenRepository } from '../../ports/IRefreshTokenRepository';
import {
  ActualizarPerfilData,
  IUsuarioRepository,
} from '../../ports/IUsuarioRepository';

export interface ActualizarPerfilInput {
  usuarioId: string;
  nombre?: string;
  telefono?: string;
  barrioId?: number;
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
 *    los refresh tokens para cerrar las demás sesiones.
 */
export class ActualizarPerfilUseCase {
  constructor(
    private readonly usuarioRepo: IUsuarioRepository,
    private readonly barrioRepo: IBarrioRepository,
    private readonly hasher: IHasher,
    private readonly refreshRepo: IRefreshTokenRepository,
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
      passwordHash,
    });

    const cambios: ActualizarPerfilData = {};
    if (input.nombre !== undefined) cambios.nombre = actualizado.nombre;
    if (input.telefono !== undefined) cambios.telefono = actualizado.telefono;
    if (input.barrioId !== undefined) cambios.barrioId = input.barrioId;
    if (passwordHash !== undefined) cambios.passwordHash = passwordHash;

    const guardado = await this.usuarioRepo.actualizarPerfil(usuario.id, cambios);

    if (passwordHash !== undefined) {
      await this.refreshRepo.revocarTodosDeUsuario(usuario.id);
    }

    return guardado.aPublico();
  }
}
