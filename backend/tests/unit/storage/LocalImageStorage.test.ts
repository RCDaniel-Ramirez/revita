import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { LocalImageStorage } from '../../../src/infrastructure/storage/LocalImageStorage';

const PNG_1X1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

let baseDir: string;
let storage: LocalImageStorage;

beforeEach(async () => {
  baseDir = await fs.mkdtemp(path.join(os.tmpdir(), 'revita-imagenes-'));
  storage = new LocalImageStorage(baseDir);
});

afterEach(async () => {
  await fs.rm(baseDir, { recursive: true, force: true });
});

describe('LocalImageStorage (RNF14)', () => {
  it('guarda una imagen válida con nombre UUID y URL /uploads', async () => {
    const url = await storage.guardar(PNG_1X1);

    expect(url).toMatch(
      /^\/uploads\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.png$/,
    );
    const archivos = await fs.readdir(baseDir);
    expect(archivos).toHaveLength(1);
    expect(archivos[0]).toBe(url.replace('/uploads/', ''));

    const guardado = await fs.readFile(path.join(baseDir, archivos[0]!));
    expect(guardado.subarray(0, 8)).toEqual(
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    );
  });

  it('rechaza con 400 un archivo que no es JPG ni PNG y no escribe nada', async () => {
    await expect(storage.guardar(Buffer.from('no soy una imagen'))).rejects.toMatchObject({
      statusCode: 400,
      message: 'Formato no permitido. Solo se aceptan imágenes JPG o PNG.',
    });
    await expect(fs.readdir(baseDir)).resolves.toHaveLength(0);
  });

  it('rechaza una imagen dañada y borra el archivo parcial', async () => {
    const corrupta = Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      Buffer.from('datos que sharp no puede decodificar'),
    ]);

    await expect(storage.guardar(corrupta)).rejects.toMatchObject({
      statusCode: 400,
      message: 'La imagen no es válida o está dañada.',
    });
    await expect(fs.readdir(baseDir)).resolves.toHaveLength(0);
  });

  it('elimina solo URLs propias y no permite path traversal', async () => {
    const url = await storage.guardar(PNG_1X1);
    const archivoAjeno = path.join(baseDir, 'archivo-ajeno.png');
    await fs.writeFile(archivoAjeno, 'no tocar');

    await storage.eliminar(url);
    await storage.eliminar('/uploads/../../archivo-ajeno.png');
    await storage.eliminar('/uploads/archivo-ajeno.png');

    expect(await fs.readdir(baseDir)).toEqual(['archivo-ajeno.png']);
    await expect(fs.readFile(archivoAjeno, 'utf8')).resolves.toBe('no tocar');
  });
});
