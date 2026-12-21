import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { crearAuthEstrictoLimiter } from '../../../src/presentation/middlewares/rateLimit.middleware';

describe('crearAuthEstrictoLimiter (H-03)', () => {
  it('bloquea con 429 al superar el máximo configurado', async () => {
    const app = express();
    app.get('/login-simulado', crearAuthEstrictoLimiter(2), (_req, res) => {
      res.status(200).json({ ok: true });
    });

    const primera = await request(app).get('/login-simulado');
    const segunda = await request(app).get('/login-simulado');
    const tercera = await request(app).get('/login-simulado');

    expect(primera.status).toBe(200);
    expect(segunda.status).toBe(200);
    expect(tercera.status).toBe(429);
  });
});
