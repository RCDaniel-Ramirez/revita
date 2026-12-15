import { UsuarioPublico } from '../../../domain/entities/Usuario';
import { DomainError } from '../../../domain/errors/DomainError';
import { IUsuarioRepository } from '../../ports/IUsuarioRepository';

export interface ObtenerPerfilInput {
  usuarioId: string;
}

/** RF04 (lectura): devuelve el perfil del usuario autenticado, sin datos sensibles. */
export class ObtenerPerfilUseCase {
  constructor(private readonly usuarioRepo: IUsuarioRepository) {}

  async execute(input: ObtenerPerfilInput): Promise<UsuarioPublico> {
    const usuario = await this.usuarioRepo.buscarPorId(input.usuarioId);
    if (!usuario || !usuario.estaActivo()) {
      throw new DomainError('Usuario no encontrado.', 404);
    }
    return usuario.aPublico();
  }
}
