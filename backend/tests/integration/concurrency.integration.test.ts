import type { Express } from 'express';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  cargarApp,
  crearReporte,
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

describe('Integración HTTP: concurrencia en PostgreSQL', () => {
  it('dos recolecciones simultáneas del mismo reporte: una 201, otra 409 y un solo movimiento', async () => {
    const admin = await loginAdminSemilla(app);
    const sufijo = sufijoUnico();

    const correoGestor = `integracion.gestor.${sufijo}@test.com`;
    const passwordGestor = 'Gestor1234';
    const gestorCreado = await request(app)
      .post('/api/v1/admin/usuarios')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({
        nombre: 'Gestor Integración',
        correo: correoGestor,
        telefono: '3107654321',
        password: passwordGestor,
        rol: 'GESTOR',
        barrioId: 1,
      });
    expect(gestorCreado.status).toBe(201);

    const loginGestor = await request(app)
      .post('/api/v1/auth/login')
      .send({ correo: correoGestor, password: passwordGestor });
    expect(loginGestor.status).toBe(200);
    const tokenGestor = loginGestor.body.accessToken as string;

    const ciudadano = await registrarYLogin(
      app,
      `integracion.concurrencia.${sufijo}@test.com`,
      1,
    );
    const reporte = await crearReporte(app, ciudadano.accessToken, 1);

    // Plástico = 12 pts/kg; 2.5 kg = 30 puntos.
    const [primera, segunda] = await Promise.all([
      request(app)
        .post('/api/v1/recolecciones')
        .set('Authorization', `Bearer ${tokenGestor}`)
        .send({ reporteId: reporte.id, pesoKg: 2.5 }),
      request(app)
        .post('/api/v1/recolecciones')
        .set('Authorization', `Bearer ${tokenGestor}`)
        .send({ reporteId: reporte.id, pesoKg: 2.5 }),
    ]);

    expect([primera.status, segunda.status].sort()).toEqual([201, 409]);

    const historial = await request(app)
      .get('/api/v1/puntos')
      .set('Authorization', `Bearer ${ciudadano.accessToken}`);
    expect(historial.status).toBe(200);
    expect(historial.body.saldoPuntos).toBe(30);
    expect(historial.body.total).toBe(1);
    expect(historial.body.items[0]).toMatchObject({
      tipo: 'GANADO',
      puntos: 30,
    });
  });

  it('dos canjes simultáneos con saldo justo: uno 201, otro 409 y saldo nunca negativo', async () => {
    const admin = await loginAdminSemilla(app);
    const sufijo = sufijoUnico();

    const correoGestor = `integracion.gestor.canje.${sufijo}@test.com`;
    const passwordGestor = 'Gestor1234';
    const gestorCreado = await request(app)
      .post('/api/v1/admin/usuarios')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({
        nombre: 'Gestor Canje',
        correo: correoGestor,
        telefono: '3107654321',
        password: passwordGestor,
        rol: 'GESTOR',
        barrioId: 1,
      });
    expect(gestorCreado.status).toBe(201);

    const loginGestor = await request(app)
      .post('/api/v1/auth/login')
      .send({ correo: correoGestor, password: passwordGestor });
    expect(loginGestor.status).toBe(200);
    const tokenGestor = loginGestor.body.accessToken as string;

    const ciudadano = await registrarYLogin(
      app,
      `integracion.canje.${sufijo}@test.com`,
      1,
    );

    // Gana exactamente 30 puntos: 2.5 kg de Plástico (12 pts/kg).
    const reporte = await crearReporte(app, ciudadano.accessToken, 1);
    const recoleccion = await request(app)
      .post('/api/v1/recolecciones')
      .set('Authorization', `Bearer ${tokenGestor}`)
      .send({ reporteId: reporte.id, pesoKg: 2.5 });
    expect(recoleccion.status).toBe(201);
    expect(recoleccion.body.recoleccion.puntosGenerados).toBe(30);

    const recompensaCreada = await request(app)
      .post('/api/v1/admin/recompensas')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({
        nombre: `Canje concurrente ${sufijo}`,
        descripcion: 'Recompensa de prueba de concurrencia',
        costoPuntos: 30,
      });
    expect(recompensaCreada.status).toBe(201);
    const recompensaId = recompensaCreada.body.recompensa.id as number;

    const [primera, segunda] = await Promise.all([
      request(app)
        .post('/api/v1/puntos/canje')
        .set('Authorization', `Bearer ${ciudadano.accessToken}`)
        .send({ recompensaId }),
      request(app)
        .post('/api/v1/puntos/canje')
        .set('Authorization', `Bearer ${ciudadano.accessToken}`)
        .send({ recompensaId }),
    ]);

    expect([primera.status, segunda.status].sort()).toEqual([201, 409]);

    const historial = await request(app)
      .get('/api/v1/puntos')
      .set('Authorization', `Bearer ${ciudadano.accessToken}`);
    expect(historial.status).toBe(200);
    expect(historial.body.saldoPuntos).toBe(0);
    expect(historial.body.total).toBe(2);
    const canjeados = historial.body.items.filter(
      (item: { tipo: string }) => item.tipo === 'CANJEADO',
    );
    expect(canjeados).toHaveLength(1);
  });
});
