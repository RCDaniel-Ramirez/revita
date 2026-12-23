import { NextFunction, Request, Response } from 'express';
import { IUsuarioRepository } from '../../application/ports/IUsuarioRepository';

/**
 * H-02: revalida contra la base de datos que el usuario autenticado siga
 * activo y conserve el mismo rol que viaja en el access token.
 *
 * Por qué: el access token es stateless y dura 15 minutos. Si un administrador
 * es degradado o desactivado, su token seguiría siendo válido hasta expirar.
 * Este middleware se aplica a /admin, /reportes, /recolecciones y /puntos para
 * cerrar esa ventana en todas las rutas autenticadas sensibles.
 */
export const crearRevalidarActorActivo = (usuarioRepo: IUsuarioRepository) => {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const actor = req.user;
    if (!actor) {
      res.status(401).json({ error: 'Token de acceso requerido.' });
      return;
    }

    try {
      const usuario = await usuarioRepo.buscarPorId(actor.sub);
      if (!usuario || !usuario.estaActivo() || usuario.rol !== actor.rol) {
        res.status(403).json({
          error: 'No tiene permisos para realizar esta acción.',
        });
        return;
      }
      next();
    } catch (error) {
      next(error);
    }
  };
};
