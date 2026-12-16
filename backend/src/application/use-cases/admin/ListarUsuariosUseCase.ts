import { Rol, UsuarioPublico } from '../../../domain/entities/Usuario';
import { IUsuarioRepository, Paginacion } from '../../ports/IUsuarioRepository';

export interface ListarUsuariosInput extends Paginacion {
  rol?: Rol;
  activo?: boolean;
}

export interface ListadoUsuariosPublicos {
  items: UsuarioPublico[];
  total: number;
  page: number;
  limit: number;
}

const MAX_LIMIT = 100;

/** Listado paginado de usuarios para la app de escritorio del administrador (RF06). */
export class ListarUsuariosUseCase {
  constructor(private readonly usuarioRepo: IUsuarioRepository) {}

  async execute(input: ListarUsuariosInput): Promise<ListadoUsuariosPublicos> {
    // Se acotan los parámetros: evita que un cliente pida 1.000.000 de filas (RNF03).
    const page = Number.isInteger(input.page) && input.page > 0 ? input.page : 1;
    const limit = Number.isInteger(input.limit) && input.limit > 0
      ? Math.min(input.limit, MAX_LIMIT)
      : 20;

    const resultado = await this.usuarioRepo.listar(
      { rol: input.rol, activo: input.activo },
      { page, limit },
    );

    return {
      items: resultado.items.map((usuario) => usuario.aPublico()),
      total: resultado.total,
      page,
      limit,
    };
  }
}
