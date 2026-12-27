import { useMemo, useState } from 'react';
import { obtenerTableroPublico } from '../../api/tablero';
import type {
  BarrioTablero,
  MaterialTablero,
} from '../../api/tipos';
import { useSolicitud } from '../../ganchos/useSolicitud';
import { BannerApp } from '../../componentes/tablero/BannerApp';
import { BarraMateriales } from '../../componentes/tablero/BarraMateriales';
import { CarruselMateriales } from '../../componentes/tablero/CarruselMateriales';
import { DetalleBarrio } from '../../componentes/tablero/DetalleBarrio';
import { GuiaBolsas } from '../../componentes/tablero/GuiaBolsas';
import { RankingBarrios } from '../../componentes/tablero/RankingBarrios';
import { SeccionesInformativas } from '../../componentes/tablero/SeccionesInformativas';
import { TarjetaTotales } from '../../componentes/tablero/TarjetaTotales';
import { EncabezadoPublico } from '../../componentes/layout/EncabezadoPublico';
import { MarcoPagina } from '../../componentes/layout/MarcoPagina';
import { Pie } from '../../componentes/layout/Pie';
import { EstadoCarga } from '../../componentes/ui/EstadoCarga';
import { EstadoError } from '../../componentes/ui/EstadoError';
import { EstadoVacio } from '../../componentes/ui/EstadoVacio';

/**
 * Suma los materiales de todos los barrios para el desglose total de §6.2.
 * Se agrega en centésimas (como el backend) y se ordena por kilos descendentes
 * con empate por `materialId` para que el resultado sea estable.
 */
function calcularMaterialesGlobales(
  barrios: BarrioTablero[],
): MaterialTablero[] {
  const acumulado = new Map<
    number,
    {
      materialId: number;
      material: string;
      centesimas: number;
      totalRecolecciones: number;
    }
  >();

  for (const barrio of barrios) {
    for (const material of barrio.materiales) {
      const centesimas = Math.round(material.totalKilos * 100);
      const existente = acumulado.get(material.materialId);
      if (existente) {
        existente.centesimas += centesimas;
        existente.totalRecolecciones += material.totalRecolecciones;
      } else {
        acumulado.set(material.materialId, {
          materialId: material.materialId,
          material: material.material,
          centesimas,
          totalRecolecciones: material.totalRecolecciones,
        });
      }
    }
  }

  return [...acumulado.values()]
    .sort(
      (a, b) => b.centesimas - a.centesimas || a.materialId - b.materialId,
    )
    .map(({ centesimas, ...resto }) => ({
      ...resto,
      totalKilos: centesimas / 100,
    }));
}

/** Landing pública `/`: tablero RF18 + secciones editoriales (DISENO.md §6). */
export function TableroPagina() {
  const { datos, cargando, error, recargar } =
    useSolicitud(obtenerTableroPublico);
  const [barrioSeleccionadoId, setBarrioSeleccionadoId] = useState<
    number | null
  >(null);

  const barrios = datos?.porBarrio ?? [];
  const barrioSeleccionado =
    barrios.find((barrio) => barrio.barrioId === barrioSeleccionadoId) ??
    barrios[0] ??
    null;

  const materialesGlobales = useMemo(
    () =>
      datos ? calcularMaterialesGlobales(datos.porBarrio) : [],
    [datos],
  );

  let contenidoTablero;
  if (cargando && datos === null) {
    contenidoTablero = <EstadoCarga forma="tablero" />;
  } else if (error !== null) {
    contenidoTablero = (
      <EstadoError mensaje={error} alReintentar={recargar} />
    );
  } else if (datos === null || datos.porBarrio.length === 0) {
    contenidoTablero = (
      <EstadoVacio
        icono="reciclar"
        titulo="Aún no hay recolecciones registradas"
        descripcion="Cuando los gestores registren la primera recolección, verás los totales y el ranking aquí."
      />
    );
  } else {
    contenidoTablero = (
      <>
        <TarjetaTotales
          totalKilos={datos.totalKilos}
          totalRecolecciones={datos.totalRecolecciones}
          barriosConRecoleccion={datos.porBarrio.length}
        />
        <p className="mt-3 text-cuerpo-sm text-tinta-suave">
          Datos según la última recolección registrada.
        </p>

        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <RankingBarrios
              barrios={datos.porBarrio}
              seleccionadoId={barrioSeleccionado?.barrioId ?? null}
              alSeleccionar={setBarrioSeleccionadoId}
            />
          </div>
          <div className="lg:col-span-5">
            {barrioSeleccionado ? (
              <DetalleBarrio barrio={barrioSeleccionado} />
            ) : null}
          </div>
        </div>

        <div className="mt-10 border-t border-borde pt-8">
          <h2 className="font-cuerpo text-etiqueta uppercase text-tinta-tenue">
            Desglose total por material
          </h2>
          <p className="mt-2 text-cuerpo-sm text-tinta-suave">
            Del total reciclado:
          </p>
          <BarraMateriales
            materiales={materialesGlobales}
            totalKilos={datos.totalKilos}
            mostrarPorcentaje
            mostrarRecolecciones={false}
          />
        </div>
      </>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-fondo">
      <EncabezadoPublico />

      <main className="flex-1">
        <section
          id="tablero"
          className="scroll-mt-20 bg-fondo py-16 md:py-24"
        >
          <MarcoPagina>
            <p className="text-etiqueta uppercase text-tinta-tenue">
              Tablero público de reciclaje
            </p>
            <h1 className="mt-2 text-display text-tinta">
              Lo que el barrio recicla, en cifras
            </h1>
            <div className="mt-10">{contenidoTablero}</div>
          </MarcoPagina>
        </section>

        <CarruselMateriales />
        <GuiaBolsas />
        <SeccionesInformativas />
        <BannerApp />
      </main>

      <Pie />
    </div>
  );
}
