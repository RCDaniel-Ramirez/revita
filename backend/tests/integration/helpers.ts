import 'dotenv/config';
import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import type { Express } from 'express';
import type { Prisma } from '@prisma/client';
import request from 'supertest';

let appPromise: Promise<Express> | null = null;
const sufijosCreados: string[] = [];
const hashesRefreshAdmin: string[] = [];

/**
 * Carga la app después de fijar un límite de autenticación alto para las
 * pruebas (las suites hacen varios register/login por ejecución).
 */
export const cargarApp = async (): Promise<Express> => {
  if (!appPromise) {
    process.env.AUTH_RATE_LIMIT_MAX = '1000';
    appPromise = import('../../src/app').then((modulo) => modulo.app);
  }
  return appPromise;
};

export const desconectarPrisma = async (): Promise<void> => {
  const { prisma } = await import('../../src/infrastructure/database/prismaClient');
  await prisma.$disconnect();
};

export const sufijoUnico = (): string => {
  const sufijo = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  sufijosCreados.push(sufijo);
  return sufijo;
};

export const PNG_1X1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

export const PASSWORD_PRUEBA = 'Clave1234';

export interface SesionPrueba {
  usuario: Record<string, unknown> & { id: string };
  accessToken: string;
  refreshToken: string;
  correo: string;
  password: string;
}

export const registrarYLogin = async (
  app: Express,
  correo: string,
  barrioId = 1,
  nombre = 'Usuario Integración',
): Promise<SesionPrueba> => {
  const password = PASSWORD_PRUEBA;
  const registro = await request(app).post('/api/v1/auth/register').send({
    nombre,
    correo,
    telefono: '3001234567',
    password,
    barrioId,
    aceptaDatos: true,
  });
  if (registro.status !== 201) {
    throw new Error(`Registro falló (${registro.status}): ${JSON.stringify(registro.body)}`);
  }

  const login = await request(app)
    .post('/api/v1/auth/login')
    .send({ correo, password });
  if (login.status !== 200) {
    throw new Error(`Login falló (${login.status}): ${JSON.stringify(login.body)}`);
  }

  return {
    usuario: registro.body.usuario,
    accessToken: login.body.accessToken,
    refreshToken: login.body.refreshToken,
    correo,
    password,
  };
};

export const loginAdminSemilla = async (app: Express) => {
  const login = await request(app).post('/api/v1/auth/login').send({
    correo: 'admin@reciclaje.local',
    password: 'Admin123*',
  });
  if (login.status !== 200) {
    throw new Error(`Login admin semilla falló (${login.status}): ${JSON.stringify(login.body)}`);
  }
  const refreshToken = login.body.refreshToken as string;
  hashesRefreshAdmin.push(
    crypto.createHash('sha256').update(refreshToken).digest('hex'),
  );
  return {
    accessToken: login.body.accessToken as string,
    refreshToken,
    usuario: login.body.usuario as { id: string },
  };
};

export const crearReporte = async (
  app: Express,
  accessToken: string,
  materialId = 1,
): Promise<{ id: string; fotoUrl: string | null; estado: string; barrioId: number }> => {
  const respuesta = await request(app)
    .post('/api/v1/reportes')
    .set('Authorization', `Bearer ${accessToken}`)
    .field('materialId', String(materialId))
    .field('descripcion', 'Reporte de integración')
    .attach('foto', PNG_1X1, { filename: 'foto.png', contentType: 'image/png' });

  if (respuesta.status !== 201) {
    throw new Error(`Crear reporte falló (${respuesta.status}): ${JSON.stringify(respuesta.body)}`);
  }
  return respuesta.body.reporte;
};

/**
 * Limpia en afterAll solo los datos creados por esta suite (identificados por
 * los sufijos únicos generados aquí) y las fotografías asociadas. Evita dejar
 * usuarios, tokens, reportes, recolecciones, movimientos o recompensas en la
 * BD de desarrollo y archivos huérfanos en uploads/.
 */
export const limpiarDatosPrueba = async (): Promise<void> => {
  const { prisma } = await import('../../src/infrastructure/database/prismaClient');

  const usuarios =
    sufijosCreados.length === 0
      ? []
      : await prisma.usuario.findMany({
          where: {
            correo: { startsWith: 'integracion.' },
            OR: sufijosCreados.map((sufijo) => ({
              correo: { contains: sufijo },
            })),
          },
          select: { id: true },
        });
  const usuarioIds = usuarios.map((usuario) => usuario.id);

  const recompensas =
    sufijosCreados.length === 0
      ? []
      : await prisma.recompensa.findMany({
          where: {
            nombre: { startsWith: 'Canje concurrente ' },
            OR: sufijosCreados.map((sufijo) => ({
              nombre: { contains: sufijo },
            })),
          },
          select: { id: true },
        });
  const recompensaIds = recompensas.map((recompensa) => recompensa.id);

  const reportes =
    usuarioIds.length === 0
      ? []
      : await prisma.reporte.findMany({
          where: { ciudadanoId: { in: usuarioIds } },
          select: { id: true, fotoUrl: true },
        });
  const reporteIds = reportes.map((reporte) => reporte.id);

  const condicionesRecoleccion: Prisma.RecoleccionWhereInput[] = [];
  if (usuarioIds.length > 0) {
    condicionesRecoleccion.push({ gestorId: { in: usuarioIds } });
  }
  if (reporteIds.length > 0) {
    condicionesRecoleccion.push({ reporteId: { in: reporteIds } });
  }
  const recolecciones =
    condicionesRecoleccion.length === 0
      ? []
      : await prisma.recoleccion.findMany({
          where: { OR: condicionesRecoleccion },
          select: { id: true },
        });
  const recoleccionIds = recolecciones.map((recoleccion) => recoleccion.id);

  const condicionesMovimiento: Prisma.MovimientoPuntosWhereInput[] = [];
  if (usuarioIds.length > 0) {
    condicionesMovimiento.push({ ciudadanoId: { in: usuarioIds } });
  }
  if (recoleccionIds.length > 0) {
    condicionesMovimiento.push({ recoleccionId: { in: recoleccionIds } });
  }
  if (recompensaIds.length > 0) {
    condicionesMovimiento.push({ recompensaId: { in: recompensaIds } });
  }
  if (condicionesMovimiento.length > 0) {
    await prisma.movimientoPuntos.deleteMany({
      where: { OR: condicionesMovimiento },
    });
  }

  if (recoleccionIds.length > 0) {
    await prisma.recoleccion.deleteMany({
      where: { id: { in: recoleccionIds } },
    });
  }
  if (reporteIds.length > 0) {
    await prisma.reporte.deleteMany({ where: { id: { in: reporteIds } } });
  }
  if (recompensaIds.length > 0) {
    await prisma.recompensa.deleteMany({
      where: { id: { in: recompensaIds } },
    });
  }

  const condicionesToken: Prisma.RefreshTokenWhereInput[] = [];
  if (usuarioIds.length > 0) {
    condicionesToken.push({ usuarioId: { in: usuarioIds } });
  }
  if (hashesRefreshAdmin.length > 0) {
    condicionesToken.push({ tokenHash: { in: hashesRefreshAdmin } });
  }
  if (condicionesToken.length > 0) {
    await prisma.refreshToken.deleteMany({ where: { OR: condicionesToken } });
  }
  if (usuarioIds.length > 0) {
    await prisma.usuario.deleteMany({ where: { id: { in: usuarioIds } } });
  }

  const uploadsDir = path.resolve(process.cwd(), process.env.UPLOAD_DIR ?? 'uploads');
  for (const reporte of reportes) {
    if (!reporte.fotoUrl) continue; // Reportes sin foto (fotoUrl null).
    const nombreArchivo = path.basename(reporte.fotoUrl);
    if (!/^[0-9a-f-]{36}\.(jpg|png)$/i.test(nombreArchivo)) continue;
    try {
      await fs.rm(path.join(uploadsDir, nombreArchivo), { force: true });
    } catch (error) {
      console.error(`No se pudo eliminar ${nombreArchivo} de uploads/:`, error);
    }
  }

  sufijosCreados.length = 0;
  hashesRefreshAdmin.length = 0;
};
