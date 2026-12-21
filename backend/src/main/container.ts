import { CambiarEstadoUsuarioUseCase } from '../application/use-cases/admin/CambiarEstadoUsuarioUseCase';
import { CambiarRolUsuarioUseCase } from '../application/use-cases/admin/CambiarRolUsuarioUseCase';
import { CrearUsuarioInternoUseCase } from '../application/use-cases/admin/CrearUsuarioInternoUseCase';
import { ListarUsuariosUseCase } from '../application/use-cases/admin/ListarUsuariosUseCase';
import { LoginUseCase } from '../application/use-cases/auth/LoginUseCase';
import { ActualizarPerfilUseCase } from '../application/use-cases/auth/ActualizarPerfilUseCase';
import { LogoutUseCase } from '../application/use-cases/auth/LogoutUseCase';
import { ObtenerPerfilUseCase } from '../application/use-cases/auth/ObtenerPerfilUseCase';
import { RefrescarTokenUseCase } from '../application/use-cases/auth/RefrescarTokenUseCase';
import { RegistrarCiudadanoUseCase } from '../application/use-cases/auth/RegistrarCiudadanoUseCase';
import { CancelarReporteUseCase } from '../application/use-cases/reportes/CancelarReporteUseCase';
import { CrearReporteUseCase } from '../application/use-cases/reportes/CrearReporteUseCase';
import { ListarMisReportesUseCase } from '../application/use-cases/reportes/ListarMisReportesUseCase';
import { ListarReportesPendientesUseCase } from '../application/use-cases/recolecciones/ListarReportesPendientesUseCase';
import { RegistrarRecoleccionUseCase } from '../application/use-cases/recolecciones/RegistrarRecoleccionUseCase';
import { CanjearRecompensaUseCase } from '../application/use-cases/puntos/CanjearRecompensaUseCase';
import { ObtenerHistorialPuntosUseCase } from '../application/use-cases/puntos/ObtenerHistorialPuntosUseCase';
import { ActualizarRecompensaUseCase } from '../application/use-cases/recompensas/ActualizarRecompensaUseCase';
import { CambiarEstadoRecompensaUseCase } from '../application/use-cases/recompensas/CambiarEstadoRecompensaUseCase';
import { CrearRecompensaUseCase } from '../application/use-cases/recompensas/CrearRecompensaUseCase';
import { ListarRecompensasUseCase } from '../application/use-cases/recompensas/ListarRecompensasUseCase';
import { ActualizarBarrioUseCase } from '../application/use-cases/catalogos/ActualizarBarrioUseCase';
import { ActualizarMaterialUseCase } from '../application/use-cases/catalogos/ActualizarMaterialUseCase';
import { CambiarEstadoBarrioUseCase } from '../application/use-cases/catalogos/CambiarEstadoBarrioUseCase';
import { CambiarEstadoMaterialUseCase } from '../application/use-cases/catalogos/CambiarEstadoMaterialUseCase';
import { CrearBarrioUseCase } from '../application/use-cases/catalogos/CrearBarrioUseCase';
import { CrearMaterialUseCase } from '../application/use-cases/catalogos/CrearMaterialUseCase';
import { ListarBarriosActivosUseCase } from '../application/use-cases/catalogos/ListarBarriosActivosUseCase';
import { ListarBarriosUseCase } from '../application/use-cases/catalogos/ListarBarriosUseCase';
import { ListarMaterialesActivosUseCase } from '../application/use-cases/catalogos/ListarMaterialesActivosUseCase';
import { ListarMaterialesUseCase } from '../application/use-cases/catalogos/ListarMaterialesUseCase';
import { ObtenerTableroPublicoUseCase } from '../application/use-cases/tablero/ObtenerTableroPublicoUseCase';
import { prisma } from '../infrastructure/database/prismaClient';
import { PrismaBarrioRepository } from '../infrastructure/database/PrismaBarrioRepository';
import { PrismaMaterialRepository } from '../infrastructure/database/PrismaMaterialRepository';
import { PrismaPuntosRepository } from '../infrastructure/database/PrismaPuntosRepository';
import { PrismaRecoleccionRepository } from '../infrastructure/database/PrismaRecoleccionRepository';
import { PrismaRecompensaRepository } from '../infrastructure/database/PrismaRecompensaRepository';
import { PrismaRefreshTokenRepository } from '../infrastructure/database/PrismaRefreshTokenRepository';
import { PrismaReporteRepository } from '../infrastructure/database/PrismaReporteRepository';
import { PrismaTableroRepository } from '../infrastructure/database/PrismaTableroRepository';
import { PrismaUsuarioRepository } from '../infrastructure/database/PrismaUsuarioRepository';
import { BcryptHasher } from '../infrastructure/security/BcryptHasher';
import { tokenService } from '../infrastructure/security/tokenService';
import { LocalImageStorage } from '../infrastructure/storage/LocalImageStorage';
import { crearAdminController } from '../presentation/controllers/admin.controller';
import { crearAuthController } from '../presentation/controllers/auth.controller';
import { crearCatalogoController } from '../presentation/controllers/catalogo.controller';
import { crearPuntosController } from '../presentation/controllers/puntos.controller';
import { crearRecoleccionController } from '../presentation/controllers/recoleccion.controller';
import { crearRecompensaController } from '../presentation/controllers/recompensa.controller';
import { crearReporteController } from '../presentation/controllers/reporte.controller';
import { crearTableroController } from '../presentation/controllers/tablero.controller';
import { crearRevalidarActorActivo } from '../presentation/middlewares/actorActivo.middleware';

/**
 * Composition Root.
 *
 * Único lugar donde la infraestructura concreta (Prisma, bcrypt, JWT) se une
 * con los casos de uso. Las capas internas no se conocen entre sí: aquí se
 * inyectan las dependencias (RNF11).
 */

const usuarioRepo = new PrismaUsuarioRepository(prisma);
const barrioRepo = new PrismaBarrioRepository(prisma);
const materialRepo = new PrismaMaterialRepository(prisma);
const refreshRepo = new PrismaRefreshTokenRepository(prisma);
const reporteRepo = new PrismaReporteRepository(prisma);
const recoleccionRepo = new PrismaRecoleccionRepository(prisma);
const recompensaRepo = new PrismaRecompensaRepository(prisma);
const puntosRepo = new PrismaPuntosRepository(prisma);
const tableroRepo = new PrismaTableroRepository(prisma);
const hasher = new BcryptHasher();
const imageStorage = new LocalImageStorage();

/** H-02: middleware de revalidación del actor en BD para las rutas /admin. */
export const revalidarActorActivo = crearRevalidarActorActivo(usuarioRepo);

export const authController = crearAuthController({
  registrarCiudadano: new RegistrarCiudadanoUseCase(usuarioRepo, barrioRepo, hasher),
  login: new LoginUseCase(usuarioRepo, refreshRepo, hasher, tokenService),
  refrescarToken: new RefrescarTokenUseCase(usuarioRepo, refreshRepo, tokenService),
  logout: new LogoutUseCase(refreshRepo, tokenService),
  obtenerPerfil: new ObtenerPerfilUseCase(usuarioRepo),
  actualizarPerfil: new ActualizarPerfilUseCase(usuarioRepo, barrioRepo, hasher),
});

export const adminController = crearAdminController({
  crearUsuario: new CrearUsuarioInternoUseCase(usuarioRepo, barrioRepo, hasher),
  listarUsuarios: new ListarUsuariosUseCase(usuarioRepo),
  cambiarRol: new CambiarRolUsuarioUseCase(usuarioRepo),
  cambiarEstado: new CambiarEstadoUsuarioUseCase(usuarioRepo),
});

export const reporteController = crearReporteController({
  crearReporte: new CrearReporteUseCase(usuarioRepo, materialRepo, reporteRepo),
  listarMisReportes: new ListarMisReportesUseCase(reporteRepo),
  cancelarReporte: new CancelarReporteUseCase(reporteRepo),
  imageStorage,
});

export const recoleccionController = crearRecoleccionController({
  listarPendientes: new ListarReportesPendientesUseCase(reporteRepo),
  registrarRecoleccion: new RegistrarRecoleccionUseCase(usuarioRepo, recoleccionRepo),
});

export const puntosController = crearPuntosController({
  obtenerHistorial: new ObtenerHistorialPuntosUseCase(puntosRepo),
  canjear: new CanjearRecompensaUseCase(puntosRepo),
});

export const recompensaController = crearRecompensaController({
  listarRecompensas: new ListarRecompensasUseCase(recompensaRepo),
  crearRecompensa: new CrearRecompensaUseCase(recompensaRepo),
  actualizarRecompensa: new ActualizarRecompensaUseCase(recompensaRepo),
  cambiarEstadoRecompensa: new CambiarEstadoRecompensaUseCase(recompensaRepo),
});

export const tableroController = crearTableroController({
  obtenerTableroPublico: new ObtenerTableroPublicoUseCase(tableroRepo),
});

export const catalogoController = crearCatalogoController({
  listarBarriosActivos: new ListarBarriosActivosUseCase(barrioRepo),
  listarBarrios: new ListarBarriosUseCase(barrioRepo),
  crearBarrio: new CrearBarrioUseCase(barrioRepo),
  actualizarBarrio: new ActualizarBarrioUseCase(barrioRepo),
  cambiarEstadoBarrio: new CambiarEstadoBarrioUseCase(barrioRepo),
  listarMaterialesActivos: new ListarMaterialesActivosUseCase(materialRepo),
  listarMateriales: new ListarMaterialesUseCase(materialRepo),
  crearMaterial: new CrearMaterialUseCase(materialRepo),
  actualizarMaterial: new ActualizarMaterialUseCase(materialRepo),
  cambiarEstadoMaterial: new CambiarEstadoMaterialUseCase(materialRepo),
});
