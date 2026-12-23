import type { Express } from 'express';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  cargarApp,
  desconectarPrisma,
  limpiarDatosPrueba,
  loginAdminSemilla,
  registrarYLogin,
  sufijoUnico,
} from './helpers';

let app: Express;

beforeAll(async () => {
  app = await cargarApp();
});

afterAll(async () => {
  try {
    await limpiarDatosPrueba();
  } finally {
    await desconectarPrisma();
  }
});

describe('Integración HTTP: sesiones, RF04 y administración', () => {
  it('H-01: dos refresh concurrentes con el mismo token dan un 200 y un 401', async () => {
    const sufijo = sufijoUnico();
    const sesion = await registrarYLogin(
      app,
      `integracion.refresh.${sufijo}@test.com`,
      1,
    );

    const [primera, segunda] = await Promise.all([
      request(app)
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: sesion.refreshToken }),
      request(app)
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: sesion.refreshToken }),
    ]);

    const estados = [primera.status, segunda.status].sort();
    expect(estados).toEqual([200, 401]);

    const ganadora = primera.status === 200 ? primera : segunda;
    const perdedora = primera.status === 401 ? primera : segunda;
    expect(perdedora.body.error).toBe('Token de actualización inválido o expirado.');
    expect(ganadora.body.refreshToken).toBeTruthy();

    // El refresh emitido por la petición ganadora sí funciona una vez.
    const siguiente = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: ganadora.body.refreshToken });
    expect(siguiente.status).toBe(200);
  });

  it('RF04/H-05: cambiar la contraseña revoca las sesiones y exige la actual', async () => {
    const sufijo = sufijoUnico();
    const sesion = await registrarYLogin(
      app,
      `integracion.perfil.${sufijo}@test.com`,
      1,
    );

    const segundaSesion = await request(app)
      .post('/api/v1/auth/login')
      .send({ correo: sesion.correo, password: sesion.password });
    expect(segundaSesion.status).toBe(200);

    const sinActual = await request(app)
      .patch('/api/v1/auth/me')
      .set('Authorization', `Bearer ${sesion.accessToken}`)
      .send({ passwordNueva: 'NuevaClave123' });
    expect(sinActual.status).toBe(400);

    const incorrecta = await request(app)
      .patch('/api/v1/auth/me')
      .set('Authorization', `Bearer ${sesion.accessToken}`)
      .send({ passwordActual: 'Incorrecta1', passwordNueva: 'NuevaClave123' });
    expect(incorrecta.status).toBe(400);

    const cambio = await request(app)
      .patch('/api/v1/auth/me')
      .set('Authorization', `Bearer ${sesion.accessToken}`)
      .send({
        nombre: 'Perfil Actualizado',
        barrioId: 3,
        passwordActual: sesion.password,
        passwordNueva: 'NuevaClave123',
      });
    expect(cambio.status).toBe(200);
    expect(cambio.body.usuario).toMatchObject({
      nombre: 'Perfil Actualizado',
      barrioId: 3,
      correo: sesion.correo,
      rol: 'CIUDADANO',
    });
    expect(cambio.body.usuario).not.toHaveProperty('passwordHash');

    // Todas las sesiones previas quedan revocadas en la misma transacción.
    const refreshViejo = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: sesion.refreshToken });
    const refreshSegundo = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: segundaSesion.body.refreshToken });
    expect(refreshViejo.status).toBe(401);
    expect(refreshSegundo.status).toBe(401);

    const loginVieja = await request(app)
      .post('/api/v1/auth/login')
      .send({ correo: sesion.correo, password: sesion.password });
    expect(loginVieja.status).toBe(401);

    const loginNueva = await request(app)
      .post('/api/v1/auth/login')
      .send({ correo: sesion.correo, password: 'NuevaClave123' });
    expect(loginNueva.status).toBe(200);
  });

  it('H-02/H-05: un administrador degradado o desactivado pierde acceso y sesiones de inmediato', async () => {
    const admin = await loginAdminSemilla(app);
    const sufijo = sufijoUnico();

    const crearAdmin = async (etiqueta: string) => {
      const correo = `integracion.admin.${etiqueta}.${sufijo}@test.com`;
      const password = 'AdminClave123';
      const creado = await request(app)
        .post('/api/v1/admin/usuarios')
        .set('Authorization', `Bearer ${admin.accessToken}`)
        .send({
          nombre: `Admin ${etiqueta}`,
          correo,
          telefono: '3101234567',
          password,
          rol: 'ADMIN',
          barrioId: 1,
        });
      expect(creado.status).toBe(201);
      const login = await request(app)
        .post('/api/v1/auth/login')
        .send({ correo, password });
      expect(login.status).toBe(200);
      return {
        id: creado.body.usuario.id as string,
        accessToken: login.body.accessToken as string,
        refreshToken: login.body.refreshToken as string,
      };
    };

    // --- Degradación de rol ---
    const adminDegradado = await crearAdmin('degradado');
    const cambioRol = await request(app)
      .patch(`/api/v1/admin/usuarios/${adminDegradado.id}/rol`)
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({ rol: 'GESTOR' });
    expect(cambioRol.status).toBe(200);

    // El access token anterior dice ADMIN, pero la BD ya dice GESTOR.
    const accesoTrasDegradar = await request(app)
      .get('/api/v1/admin/usuarios')
      .set('Authorization', `Bearer ${adminDegradado.accessToken}`);
    expect(accesoTrasDegradar.status).toBe(403);

    const refreshTrasDegradar = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: adminDegradado.refreshToken });
    expect(refreshTrasDegradar.status).toBe(401);

    // --- Desactivación ---
    const adminDesactivado = await crearAdmin('desactivado');
    const desactivar = await request(app)
      .patch(`/api/v1/admin/usuarios/${adminDesactivado.id}/estado`)
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({ activo: false });
    expect(desactivar.status).toBe(200);

    const accesoTrasDesactivar = await request(app)
      .get('/api/v1/admin/usuarios')
      .set('Authorization', `Bearer ${adminDesactivado.accessToken}`);
    expect(accesoTrasDesactivar.status).toBe(403);

    const refreshTrasDesactivar = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: adminDesactivado.refreshToken });
    expect(refreshTrasDesactivar.status).toBe(401);
  });

  it('H-02: un gestor o ciudadano desactivado pierde acceso a recolecciones, reportes y puntos', async () => {
    const admin = await loginAdminSemilla(app);
    const sufijo = sufijoUnico();

    // --- GESTOR desactivado: no puede listar pendientes ni registrar recolecciones ---
    const correoGestor = `integracion.gestor.desactivado.${sufijo}@test.com`;
    const passwordGestor = 'Gestor1234';
    const gestorCreado = await request(app)
      .post('/api/v1/admin/usuarios')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({
        nombre: 'Gestor Desactivado',
        correo: correoGestor,
        telefono: '3107654321',
        password: passwordGestor,
        rol: 'GESTOR',
        barrioId: 1,
      });
    expect(gestorCreado.status).toBe(201);
    const gestorId = gestorCreado.body.usuario.id as string;

    const loginGestor = await request(app)
      .post('/api/v1/auth/login')
      .send({ correo: correoGestor, password: passwordGestor });
    expect(loginGestor.status).toBe(200);

    const desactivarGestor = await request(app)
      .patch(`/api/v1/admin/usuarios/${gestorId}/estado`)
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({ activo: false });
    expect(desactivarGestor.status).toBe(200);

    const pendientes = await request(app)
      .get('/api/v1/recolecciones/pendientes')
      .set('Authorization', `Bearer ${loginGestor.body.accessToken}`);
    expect(pendientes.status).toBe(403);

    // --- CIUDADANO desactivado: no puede ver reportes ni consultar/canjear puntos ---
    const ciudadano = await registrarYLogin(
      app,
      `integracion.ciudadano.desactivado.${sufijo}@test.com`,
      1,
    );
    const desactivarCiudadano = await request(app)
      .patch(`/api/v1/admin/usuarios/${ciudadano.usuario.id}/estado`)
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({ activo: false });
    expect(desactivarCiudadano.status).toBe(200);

    const authCiudadano = `Bearer ${ciudadano.accessToken}`;
    const misReportes = await request(app)
      .get('/api/v1/reportes/mios')
      .set('Authorization', authCiudadano);
    expect(misReportes.status).toBe(403);

    const misPuntos = await request(app)
      .get('/api/v1/puntos')
      .set('Authorization', authCiudadano);
    expect(misPuntos.status).toBe(403);
  });
});
