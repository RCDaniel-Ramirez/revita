import fs from 'fs/promises';
import path from 'path';
import type { Express } from 'express';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  cargarApp,
  desconectarPrisma,
  limpiarDatosPrueba,
  PNG_1X1,
  registrarYLogin,
  sufijoUnico,
} from './helpers';

let app: Express;
let uploadsDir: string;

const contarArchivos = async (): Promise<number> => {
  try {
    return (await fs.readdir(uploadsDir)).length;
  } catch {
    return 0;
  }
};

beforeAll(async () => {
  app = await cargarApp();
  uploadsDir = path.resolve(process.cwd(), process.env.UPLOAD_DIR ?? 'uploads');
});

afterAll(async () => {
  try {
    await limpiarDatosPrueba();
  } finally {
    await desconectarPrisma();
  }
});

describe('Integración HTTP: errores, CORS, uploads y tablero', () => {
  it('devuelve 400 ante un JSON malformado (no 500)', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"correo": "incompleto');

    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      error: 'El cuerpo de la petición no es un JSON válido.',
    });
  });

  it('devuelve 413 ante un cuerpo JSON mayor a 1 MB (no 500)', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .set('Content-Type', 'application/json')
      .send(JSON.stringify({ correo: 'a'.repeat(1.2 * 1024 * 1024) }));

    expect(res.status).toBe(413);
  });

  it('rechaza con 403 un origen CORS no permitido y acepta el configurado', async () => {
    const rechazado = await request(app)
      .get('/api/v1/health')
      .set('Origin', 'http://origen-no-permitido.test');

    expect(rechazado.status).toBe(403);
    expect(rechazado.body).toEqual({
      error: 'Origen no permitido por CORS.',
    });

    const permitido = await request(app)
      .get('/api/v1/health')
      .set('Origin', 'http://localhost:5173');

    expect(permitido.status).toBe(200);
    expect(permitido.headers['access-control-allow-origin']).toBe(
      'http://localhost:5173',
    );
  });

  it('devuelve 404 JSON uniforme en rutas inexistentes y archivos faltantes', async () => {
    const api = await request(app).get('/api/v1/ruta-que-no-existe');
    expect(api.status).toBe(404);
    expect(api.body).toEqual({ error: 'Ruta no encontrada.' });

    const upload = await request(app).get('/uploads/no-existe.png');
    expect(upload.status).toBe(404);
    expect(upload.body).toEqual({ error: 'Ruta no encontrada.' });
  });

  it('rechaza una contraseña de más de 72 bytes en el registro', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      nombre: 'Bytes Largo',
      correo: `integracion.bytes.${sufijoUnico()}@test.com`,
      telefono: '3001234567',
      password: `a1${'😀'.repeat(18)}`,
      barrioId: 1,
      aceptaDatos: true,
    });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('La contraseña no puede superar 72 bytes.');
  });

  it('dos registros concurrentes con el mismo correo: uno 201, otro 409 (P2002)', async () => {
    const sufijo = sufijoUnico();
    const cuerpo = {
      nombre: 'Registro Concurrente',
      correo: `integracion.duplicado.${sufijo}@test.com`,
      telefono: '3001234567',
      password: 'Clave1234',
      barrioId: 1,
      aceptaDatos: true,
    };

    const [primera, segunda] = await Promise.all([
      request(app).post('/api/v1/auth/register').send(cuerpo),
      request(app).post('/api/v1/auth/register').send(cuerpo),
    ]);

    expect([primera.status, segunda.status].sort()).toEqual([201, 409]);
    const perdedora = primera.status === 409 ? primera : segunda;
    expect(perdedora.body.error).toBe('El correo ya está registrado.');
  });

  it('registra y guarda ciudad y direccion opcionales en el perfil', async () => {
    const sufijo = sufijoUnico();
    const correo = `integracion.domicilio.${sufijo}@test.com`;
    const password = 'Clave1234';

    const registro = await request(app).post('/api/v1/auth/register').send({
      nombre: 'Ciudadano Domicilio',
      correo,
      telefono: '3001234567',
      password,
      barrioId: 1,
      ciudad: '  Bogotá  ',
      direccion: '  Calle 10 #5-20  ',
      aceptaDatos: true,
    });
    expect(registro.status).toBe(201);
    expect(registro.body.usuario).toMatchObject({
      ciudad: 'Bogotá',
      direccion: 'Calle 10 #5-20',
    });

    const login = await request(app)
      .post('/api/v1/auth/login')
      .send({ correo, password });
    expect(login.status).toBe(200);
    const auth = `Bearer ${login.body.accessToken}`;

    const me = await request(app).get('/api/v1/auth/me').set('Authorization', auth);
    expect(me.status).toBe(200);
    expect(me.body.usuario).toMatchObject({
      ciudad: 'Bogotá',
      direccion: 'Calle 10 #5-20',
    });

    const actualizacion = await request(app)
      .patch('/api/v1/auth/me')
      .set('Authorization', auth)
      .send({ direccion: '  Carrera 7 #1-2  ' });
    expect(actualizacion.status).toBe(200);
    expect(actualizacion.body.usuario).toMatchObject({
      ciudad: 'Bogotá',
      direccion: 'Carrera 7 #1-2',
    });
  });

  it('Multer rechaza un formulario con demasiados campos y no guarda la foto', async () => {
    const sesion = await registrarYLogin(
      app,
      `integracion.campos.${sufijoUnico()}@test.com`,
      1,
    );
    const antes = await contarArchivos();

    const peticion = request(app)
      .post('/api/v1/reportes')
      .set('Authorization', `Bearer ${sesion.accessToken}`)
      .field('materialId', '1');
    for (let i = 0; i < 10; i += 1) {
      peticion.field(`extra${i}`, 'valor');
    }
    const res = await peticion.attach('foto', PNG_1X1, {
      filename: 'foto.png',
      contentType: 'image/png',
    });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('El formulario tiene demasiados campos.');
    expect(await contarArchivos()).toBe(antes);
  });

  it('expone el tablero público contra la vista v_tablero_publico', async () => {
    const res = await request(app).get('/api/v1/tablero/publico');

    expect(res.status).toBe(200);
    expect(res.body.tablero).toBeDefined();
    expect(typeof res.body.tablero.totalKilos).toBe('number');
    expect(typeof res.body.tablero.totalRecolecciones).toBe('number');
    expect(Array.isArray(res.body.tablero.porBarrio)).toBe(true);
  });

  it('flujo de reportes: valida coordenadas, rechaza >5 MB y no deja fotos huérfanas', async () => {
    const sufijo = sufijoUnico();
    const sesion = await registrarYLogin(
      app,
      `integracion.reportes.${sufijo}@test.com`,
      2,
      'Ciudadano Integración',
    );
    const auth = `Bearer ${sesion.accessToken}`;
    const antes = await contarArchivos();

    // Coordenadas incompletas: Zod rechaza antes de escribir la imagen (H-08)
    const coords = await request(app)
      .post('/api/v1/reportes')
      .set('Authorization', auth)
      .field('materialId', '1')
      .field('latitud', '4.65')
      .attach('foto', PNG_1X1, { filename: 'foto.png', contentType: 'image/png' });
    expect(coords.status).toBe(400);
    expect(coords.body.error).toBe('Debe indicar latitud y longitud juntas.');
    expect(await contarArchivos()).toBe(antes);

    // Cadenas solo con espacios se descartan como campos vacíos, no como 0.
    const espacios = await request(app)
      .post('/api/v1/reportes')
      .set('Authorization', auth)
      .field('materialId', '1')
      .field('latitud', '   ')
      .field('longitud', '   ')
      .attach('foto', PNG_1X1, { filename: 'foto.png', contentType: 'image/png' });
    expect(espacios.status).toBe(201);
    expect(espacios.body.reporte.latitud).toBeNull();
    expect(espacios.body.reporte.longitud).toBeNull();
    expect(await contarArchivos()).toBe(antes + 1);

    // Archivo falso: magic bytes inválidos (RNF14)
    const falso = await request(app)
      .post('/api/v1/reportes')
      .set('Authorization', auth)
      .field('materialId', '1')
      .attach('foto', Buffer.from('no soy una imagen'), {
        filename: 'falso.png',
        contentType: 'image/png',
      });
    expect(falso.status).toBe(400);
    expect(await contarArchivos()).toBe(antes + 1);

    // Archivo > 5 MB: MulterError LIMIT_FILE_SIZE -> 413 (no 500)
    const grande = Buffer.alloc(6 * 1024 * 1024, 1);
    grande.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
    const demasiadoGrande = await request(app)
      .post('/api/v1/reportes')
      .set('Authorization', auth)
      .field('materialId', '1')
      .attach('foto', grande, { filename: 'grande.png', contentType: 'image/png' });
    expect(demasiadoGrande.status).toBe(413);
    expect(await contarArchivos()).toBe(antes + 1);

    // Caso de uso rechaza el material: la foto guardada se elimina
    const materialMalo = await request(app)
      .post('/api/v1/reportes')
      .set('Authorization', auth)
      .field('materialId', '99999')
      .attach('foto', PNG_1X1, { filename: 'foto.png', contentType: 'image/png' });
    expect(materialMalo.status).toBe(400);
    expect(await contarArchivos()).toBe(antes + 1);

    // Reporte válido: 201, archivo persistido y servido con cabeceras seguras
    const valido = await request(app)
      .post('/api/v1/reportes')
      .set('Authorization', auth)
      .field('materialId', '1')
      .field('latitud', '4.651234')
      .field('longitud', '-74.051234')
      .attach('foto', PNG_1X1, { filename: 'foto.png', contentType: 'image/png' });
    expect(valido.status).toBe(201);
    expect(valido.body.reporte.fotoUrl).toMatch(
      /^\/uploads\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.png$/,
    );
    expect(valido.body.reporte.barrioId).toBe(2);
    expect(await contarArchivos()).toBe(antes + 2);

    const foto = await request(app).get(valido.body.reporte.fotoUrl);
    expect(foto.status).toBe(200);
    expect(foto.headers['content-type']).toContain('image/png');
    expect(foto.headers['x-content-type-options']).toBe('nosniff');
  });

  it('permite crear un reporte sin foto con direccion manual (fotoUrl null)', async () => {
    const sufijo = sufijoUnico();
    const sesion = await registrarYLogin(
      app,
      `integracion.sinfoto.${sufijo}@test.com`,
      2,
      'Ciudadano Sin Foto',
    );
    const auth = `Bearer ${sesion.accessToken}`;
    const antes = await contarArchivos();

    const respuesta = await request(app)
      .post('/api/v1/reportes')
      .set('Authorization', auth)
      .field('materialId', '1')
      .field('direccion', '  Calle 10 #5-20  ');

    expect(respuesta.status).toBe(201);
    expect(respuesta.body.reporte.fotoUrl).toBeNull();
    expect(respuesta.body.reporte.direccion).toBe('Calle 10 #5-20');
    expect(await contarArchivos()).toBe(antes);

    const listado = await request(app)
      .get('/api/v1/reportes/mios')
      .set('Authorization', auth);
    expect(listado.status).toBe(200);
    expect(listado.body.items[0]).toMatchObject({
      fotoUrl: null,
      direccion: 'Calle 10 #5-20',
    });
  });
});
