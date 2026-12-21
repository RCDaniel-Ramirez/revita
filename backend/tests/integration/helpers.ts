import 'dotenv/config';
import type { Express } from 'express';
import request from 'supertest';

let appPromise: Promise<Express> | null = null;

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

export const sufijoUnico = (): string =>
  `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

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
  return {
    accessToken: login.body.accessToken as string,
    refreshToken: login.body.refreshToken as string,
    usuario: login.body.usuario as { id: string },
  };
};

export const crearReporte = async (
  app: Express,
  accessToken: string,
  materialId = 1,
): Promise<{ id: string; fotoUrl: string; estado: string; barrioId: number }> => {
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
