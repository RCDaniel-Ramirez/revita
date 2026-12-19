import { ITableroRepository } from '../../ports/ITableroRepository';

export interface MaterialTablero {
  materialId: number;
  material: string;
  totalKilos: number;
  totalRecolecciones: number;
}

export interface BarrioTablero {
  barrioId: number;
  barrio: string;
  totalKilos: number;
  totalRecolecciones: number;
  materiales: MaterialTablero[];
}

export interface TableroPublico {
  totalKilos: number;
  totalRecolecciones: number;
  porBarrio: BarrioTablero[];
}

/** Los kilos se agregan en centésimas para no arrastrar errores de coma flotante. */
const aCentesimas = (kilos: number): number => Math.round(kilos * 100);
const aKilos = (centesimas: number): number => centesimas / 100;

/**
 * RF18: tablero público con los kilos reciclados por barrio y por material.
 *
 * El caso de uso agrupa las filas de la vista v_tablero_publico en la forma
 * que consumen las gráficas de la web. Ordena de mayor a menor kilos para que
 * el ranking sea estable sin que el cliente tenga que ordenar.
 */
export class ObtenerTableroPublicoUseCase {
  constructor(private readonly tableroRepo: ITableroRepository) {}

  async execute(): Promise<TableroPublico> {
    const filas = await this.tableroRepo.obtenerFilas();

    const porBarrio = new Map<
      number,
      {
        barrioId: number;
        barrio: string;
        centesimas: number;
        totalRecolecciones: number;
        materiales: Array<MaterialTablero & { centesimas: number }>;
      }
    >();

    let totalCentesimas = 0;
    let totalRecolecciones = 0;

    for (const fila of filas) {
      const centesimas = aCentesimas(fila.totalKilos);
      totalCentesimas += centesimas;
      totalRecolecciones += fila.totalRecolecciones;

      let barrio = porBarrio.get(fila.barrioId);
      if (!barrio) {
        barrio = {
          barrioId: fila.barrioId,
          barrio: fila.barrio,
          centesimas: 0,
          totalRecolecciones: 0,
          materiales: [],
        };
        porBarrio.set(fila.barrioId, barrio);
      }

      barrio.centesimas += centesimas;
      barrio.totalRecolecciones += fila.totalRecolecciones;
      barrio.materiales.push({
        materialId: fila.materialId,
        material: fila.material,
        centesimas,
        totalKilos: aKilos(centesimas),
        totalRecolecciones: fila.totalRecolecciones,
      });
    }

    const barrios: BarrioTablero[] = [...porBarrio.values()]
      .sort(
        (a, b) =>
          b.centesimas - a.centesimas || a.barrioId - b.barrioId,
      )
      .map((barrio) => ({
        barrioId: barrio.barrioId,
        barrio: barrio.barrio,
        totalKilos: aKilos(barrio.centesimas),
        totalRecolecciones: barrio.totalRecolecciones,
        materiales: barrio.materiales
          .sort(
            (a, b) =>
              b.centesimas - a.centesimas || a.materialId - b.materialId,
          )
          .map(({ centesimas: _centesimas, ...material }) => material),
      }));

    return {
      totalKilos: aKilos(totalCentesimas),
      totalRecolecciones,
      porBarrio: barrios,
    };
  }
}
