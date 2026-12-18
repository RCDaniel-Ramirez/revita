import { CambiarEstadoUsuarioUseCase } from '../application/use-cases/admin/CambiarEstadoUsuarioUseCase';
import { CambiarRolUsuarioUseCase } from '../application/use-cases/admin/CambiarRolUsuarioUseCase';
import { CrearUsuarioInternoUseCase } from '../application/use-cases/admin/CrearUsuarioInternoUseCase';
import { ListarUsuariosUseCase } from '../application/use-cases/admin/ListarUsuariosUseCase';
import { LoginUseCase } from '../application/use-cases/auth/LoginUseCase';
import { LogoutUseCase } from '../application/use-cases/auth/LogoutUseCase';
import { ObtenerPerfilUseCase } from '../application/use-cases/auth/ObtenerPerfilUseCase';
import { RefrescarTokenUseCase } from '../application/use-cases/auth/RefrescarTokenUseCase';
import { RegistrarCiudadanoUseCase } from '../application/use-cases/auth/RegistrarCiudadanoUseCase';
import { CancelarReporteUseCase } from '../application/use-cases/reportes/CancelarReporteUseCase';
import { CrearReporteUseCase } from '../application/use-cases/reportes/CrearReporteUseCase';
import { ListarMisReportesUseCase } from '../application/use-cases/reportes/ListarMisReportesUseCase';
import { ListarReportesPendientesUseCase } from '../application/use-cases/recolecciones/ListarReportesPendientesUseCase';
import { RegistrarRecoleccionUseCase } from '../application/use-cases/recolecciones/RegistrarRecoleccionUseCase';
import { prisma } from '../infrastructure/database/prismaClient';
import { PrismaBarrioRepository } from '../infrastructure/database/PrismaBarrioRepository';
import { PrismaMaterialRepository } from '../infrastructure/database/PrismaMaterialRepository';
import { PrismaRecoleccionRepository } from '../infrastructure/database/PrismaRecoleccionRepository';
import { PrismaRefreshTokenRepository } from '../infrastructure/database/PrismaRefreshTokenRepository';
import { PrismaReporteRepository } from '../infrastructure/database/PrismaReporteRepository';
import { PrismaUsuarioRepository } from '../infrastructure/database/PrismaUsuarioRepository';
import { BcryptHasher } from '../infrastructure/security/BcryptHasher';
import { JwtTokenService } from '../infrastructure/security/JwtTokenService';
import { crearAdminController } from '../presentation/controllers/admin.controller';
import { crearAuthController } from '../presentation/controllers/auth.controller';
import { crearRecoleccionController } from '../presentation/controllers/recoleccion.controller';
import { crearReporteController } from '../presentation/controllers/reporte.controller';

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
const hasher = new BcryptHasher();
const tokenService = new JwtTokenService();

export const authController = crearAuthController({
  registrarCiudadano: new RegistrarCiudadanoUseCase(usuarioRepo, barrioRepo, hasher),
  login: new LoginUseCase(usuarioRepo, refreshRepo, hasher, tokenService),
  refrescarToken: new RefrescarTokenUseCase(usuarioRepo, refreshRepo, tokenService),
  logout: new LogoutUseCase(refreshRepo, tokenService),
  obtenerPerfil: new ObtenerPerfilUseCase(usuarioRepo),
});

export const adminController = crearAdminController({
  crearUsuario: new CrearUsuarioInternoUseCase(usuarioRepo, barrioRepo, hasher),
  listarUsuarios: new ListarUsuariosUseCase(usuarioRepo),
  cambiarRol: new CambiarRolUsuarioUseCase(usuarioRepo, refreshRepo),
  cambiarEstado: new CambiarEstadoUsuarioUseCase(usuarioRepo, refreshRepo),
});

export const reporteController = crearReporteController({
  crearReporte: new CrearReporteUseCase(usuarioRepo, materialRepo, reporteRepo),
  listarMisReportes: new ListarMisReportesUseCase(reporteRepo),
  cancelarReporte: new CancelarReporteUseCase(reporteRepo),
});

export const recoleccionController = crearRecoleccionController({
  listarPendientes: new ListarReportesPendientesUseCase(reporteRepo),
  registrarRecoleccion: new RegistrarRecoleccionUseCase(usuarioRepo, recoleccionRepo),
});
