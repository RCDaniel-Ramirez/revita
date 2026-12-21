import { Request, Response } from 'express';
import { CambiarEstadoUsuarioUseCase } from '../../application/use-cases/admin/CambiarEstadoUsuarioUseCase';
import { CambiarRolUsuarioUseCase } from '../../application/use-cases/admin/CambiarRolUsuarioUseCase';
import { CrearUsuarioInternoUseCase } from '../../application/use-cases/admin/CrearUsuarioInternoUseCase';
import { ListarUsuariosUseCase } from '../../application/use-cases/admin/ListarUsuariosUseCase';
import {
  cambiarEstadoSchema,
  cambiarRolSchema,
  crearUsuarioInternoSchema,
  idParamSchema,
  listarUsuariosQuerySchema,
} from '../dtos/admin.schemas';
import { actorIdOrThrow } from '../utils/request';
import { parseOrThrow } from '../utils/validation';

export interface AdminControllerDeps {
  crearUsuario: CrearUsuarioInternoUseCase;
  listarUsuarios: ListarUsuariosUseCase;
  cambiarRol: CambiarRolUsuarioUseCase;
  cambiarEstado: CambiarEstadoUsuarioUseCase;
}

export const crearAdminController = (deps: AdminControllerDeps) => ({
  crearUsuario: async (req: Request, res: Response): Promise<void> => {
    const dto = parseOrThrow(crearUsuarioInternoSchema, req.body);
    const usuario = await deps.crearUsuario.execute(dto);
    res.status(201).json({ usuario });
  },

  listarUsuarios: async (req: Request, res: Response): Promise<void> => {
    const query = parseOrThrow(listarUsuariosQuerySchema, req.query);
    const resultado = await deps.listarUsuarios.execute({
      rol: query.rol,
      activo: query.activo === undefined ? undefined : query.activo === 'true',
      page: query.page,
      limit: query.limit,
    });
    res.status(200).json(resultado);
  },

  cambiarRol: async (req: Request, res: Response): Promise<void> => {
    const { id } = parseOrThrow(idParamSchema, req.params);
    const { rol } = parseOrThrow(cambiarRolSchema, req.body);
    const usuario = await deps.cambiarRol.execute({
      usuarioId: id,
      nuevoRol: rol,
      actorId: actorIdOrThrow(req),
    });
    res.status(200).json({ usuario });
  },

  cambiarEstado: async (req: Request, res: Response): Promise<void> => {
    const { id } = parseOrThrow(idParamSchema, req.params);
    const { activo } = parseOrThrow(cambiarEstadoSchema, req.body);
    const usuario = await deps.cambiarEstado.execute({
      usuarioId: id,
      activo,
      actorId: actorIdOrThrow(req),
    });
    res.status(200).json({ usuario });
  },
});

export type AdminController = ReturnType<typeof crearAdminController>;
