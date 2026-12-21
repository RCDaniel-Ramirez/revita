import { UsuarioPublico } from '../../../domain/entities/Usuario';
import { DomainError } from '../../../domain/errors/DomainError';
import { IUsuarioRepository } from '../../ports/IUsuarioRepository';

export interface CambiarEstadoUsuarioInput {
  usuarioId: string;
  activo: boolean;
  actorId: string;
}

/**
 * RF06: activar o desactivar cuentas sin borrar su historial.
 *
 * Al desactivar se revocan todas las sesiones en la misma transacción (H-05):
 * si no, un usuario desactivado podría seguir renovando su sesión con el
 * refresh token hasta 7 días.
 */
export class CambiarEstadoUsuarioUseCase {
  constructor(private readonly usuarioRepo: IUsuarioRepository) {}

  async execute(input: CambiarEstadoUsuarioInput): Promise<UsuarioPublico> {
    if (input.usuarioId === input.actorId && input.activo === false) {
      throw new DomainError('No puede desactivar su propia cuenta.', 400);
    }

    const usuario = await this.usuarioRepo.buscarPorId(input.usuarioId);
    if (!usuario) {
      throw new DomainError('Usuario no encontrado.', 404);
    }

    if (usuario.activo === input.activo) {
      return usuario.aPublico();
    }

    const actualizado = input.activo
      ? await this.usuarioRepo.actualizarActivo(input.usuarioId, true)
      : await this.usuarioRepo.actualizarActivoYRevocarSesiones(input.usuarioId, false);

    return actualizado.aPublico();
  }
}
