import { describe, expect, it, vi } from 'vitest';
import {
  FilaTablero,
  ITableroRepository,
} from '../../../src/application/ports/ITableroRepository';
import { ObtenerTableroPublicoUseCase } from '../../../src/application/use-cases/tablero/ObtenerTableroPublicoUseCase';

const crearUseCase = (filas: FilaTablero[]) => {
  const tableroRepo: ITableroRepository = {
    obtenerFilas: vi.fn(async () => filas),
  };
  return { tableroRepo, useCase: new ObtenerTableroPublicoUseCase(tableroRepo) };
};

const fila = (
  barrioId: number,
  barrio: string,
  materialId: number,
  material: string,
  totalKilos: number,
  totalRecolecciones: number,
): FilaTablero => ({
  barrioId,
  barrio,
  materialId,
  material,
  totalKilos,
  totalRecolecciones,
});

describe('ObtenerTableroPublicoUseCase (RF18)', () => {
  it('agrupa por barrio con desglose de materiales, totales y orden por kilos', async () => {
    const { useCase } = crearUseCase([
      fila(2, 'La Esperanza', 1, 'Plástico', 10.5, 4),
      fila(2, 'La Esperanza', 2, 'Cartón', 3.25, 2),
      fila(5, 'San José', 4, 'Metal', 20, 3),
    ]);

    const resultado = await useCase.execute();

    expect(resultado).toEqual({
      totalKilos: 33.75,
      totalRecolecciones: 9,
      porBarrio: [
        {
          barrioId: 5,
          barrio: 'San José',
          totalKilos: 20,
          totalRecolecciones: 3,
          materiales: [
            {
              materialId: 4,
              material: 'Metal',
              totalKilos: 20,
              totalRecolecciones: 3,
            },
          ],
        },
        {
          barrioId: 2,
          barrio: 'La Esperanza',
          totalKilos: 13.75,
          totalRecolecciones: 6,
          materiales: [
            {
              materialId: 1,
              material: 'Plástico',
              totalKilos: 10.5,
              totalRecolecciones: 4,
            },
            {
              materialId: 2,
              material: 'Cartón',
              totalKilos: 3.25,
              totalRecolecciones: 2,
            },
          ],
        },
      ],
    });
  });

  it('devuelve un tablero vacío en ceros si aún no hay recolecciones', async () => {
    const { useCase } = crearUseCase([]);

    await expect(useCase.execute()).resolves.toEqual({
      totalKilos: 0,
      totalRecolecciones: 0,
      porBarrio: [],
    });
  });

  it('suma kilos sin errores de coma flotante (0.1 + 0.2 = 0.3)', async () => {
    const { useCase } = crearUseCase([
      fila(1, 'Centro', 1, 'Plástico', 0.1, 1),
      fila(1, 'Centro', 2, 'Cartón', 0.2, 1),
    ]);

    const resultado = await useCase.execute();

    expect(resultado.totalKilos).toBe(0.3);
    expect(resultado.porBarrio[0]?.totalKilos).toBe(0.3);
    expect(resultado.porBarrio[0]?.materiales.map((m) => m.totalKilos)).toEqual([
      0.2, 0.1,
    ]);
  });

  it('desempata por id cuando dos barrios o materiales tienen los mismos kilos', async () => {
    const { useCase } = crearUseCase([
      fila(4, 'Villa Nueva', 3, 'Vidrio', 5, 1),
      fila(1, 'Centro', 2, 'Cartón', 5, 1),
      fila(1, 'Centro', 1, 'Plástico', 5, 2),
    ]);

    const resultado = await useCase.execute();

    expect(resultado.porBarrio.map((b) => b.barrioId)).toEqual([1, 4]);
    expect(resultado.porBarrio[0]?.materiales.map((m) => m.materialId)).toEqual([
      1, 2,
    ]);
  });

  it('consulta el repositorio una sola vez', async () => {
    const { tableroRepo, useCase } = crearUseCase([]);

    await useCase.execute();

    expect(tableroRepo.obtenerFilas).toHaveBeenCalledTimes(1);
  });
});
