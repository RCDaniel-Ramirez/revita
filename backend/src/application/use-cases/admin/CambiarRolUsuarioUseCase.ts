import { Rol, UsuarioPublico } from '../../../domain/entities/Usuario';
import { DomainError } from '../../../domain/errors/DomainError';
import { IRefreshTokenRepository } from '../../ports/IRefreshTokenRepository';
import { IUsuarioRepository } from '../../ports/IUsuarioRepository';

export interface CambiarRolUsuarioInput {
  usuarioId: string;
  nuevoRol: Rol;
  actorId: string;
}

/**
 * RF06: cambio de rol por un administrador.
 *
 * Decisiones:
 *  - Un administrador no puede cambiarse el rol a sí mismo: evitaría dejar el
 *    sistema sin administradores por error.
 *  - Al cambiar el rol se revocan los refresh tokens del usuario, porque el rol
 *    viaja dentro del access token. Sin esto, un degradado conservaría permisos
 *    hasta 15 minutos. El access token vigente no se puede revocar (stateless);
 *    esa es la ventana residual asumida en el trade-off del JWT.
 */
export class CambiarRolUsuarioUseCase {
  constructor(
    private readonly usuarioRepo: IUsuarioRepository,
    private readonly refreshRepo: IRefreshTokenRepository,
  ) {}

  async execute(input: CambiarRolUsuarioInput): Promise<UsuarioPublico> {
    if (input.usuarioId === input.actorId) {
      throw new DomainError('No puede cambiar su propio rol.', 400);
    }

    const usuario = await this.usuarioRepo.buscarPorId(input.usuarioId);
    if (!usuario) {
      throw new DomainError('Usuario no encontrado.', 404);
    }

    if (usuario.rol === input.nuevoRol) {
      return usuario.aPublico();
    }

    const actualizado = await this.usuarioRepo.actualizarRol(input.usuarioId, input.nuevoRol);
    await this.refreshRepo.revocarTodosDeUsuario(input.usuarioId);

    return actualizado.aPublico();
  }
}
