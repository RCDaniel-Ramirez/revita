/**
 * Utilidades de formato con localización colombiana (`es-CO`).
 * Los números de la API se muestran tal cual llegan; aquí solo se aplica
 * el formato de presentación (separadores, unidades y fechas).
 */

const LOCALIZACION = 'es-CO';
const MENOS_TIPOGRAFICO = '−';

export function formatearNumero(
  valor: number,
  opciones?: Intl.NumberFormatOptions,
): string {
  if (!Number.isFinite(valor)) return '—';
  return new Intl.NumberFormat(LOCALIZACION, opciones).format(valor);
}

/**
 * Kilos con unidad (`kg`). Por defecto dos decimales (centésimas de la API);
 * para filas resumidas se puede pedir un decimal.
 */
export function formatearKilos(kilos: number, decimales = 2): string {
  if (!Number.isFinite(kilos)) return '—';
  const fijos = Math.min(Math.max(Math.trunc(decimales), 0), 2);
  const numero = formatearNumero(kilos, {
    minimumFractionDigits: fijos,
    maximumFractionDigits: fijos,
  });
  return `${numero} kg`;
}

/**
 * Kilos con una decima mínima y hasta dos decimales (centésimas de la API),
 * sin unidad. Para anotaciones accesibles (`aria-label`) de filas del
 * ranking, donde el diseño fija el patrón "456,2 kilos".
 */
export function formatearKilosNumerico(kilos: number): string {
  if (!Number.isFinite(kilos)) return '—';
  return formatearNumero(kilos, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 2,
  });
}

/**
 * Kilos con unidad ` kg`, con una decima mínima y hasta dos decimales.
 * Para el texto visible de filas compactas (ranking, materiales, detalle).
 */
export function formatearKilosFilas(kilos: number): string {
  return `${formatearKilosNumerico(kilos)} kg`;
}

export interface OpcionesPuntos {
  /** Añade `+` a los valores positivos y usa el signo menos tipográfico. */
  conSigno?: boolean;
}

/** Puntos enteros con separador de miles (`es-CO`). */
export function formatearPuntos(
  puntos: number,
  opciones: OpcionesPuntos = {},
): string {
  if (!Number.isFinite(puntos)) return '—';
  const numero = formatearNumero(Math.abs(puntos), {
    maximumFractionDigits: 0,
  });
  if (!opciones.conSigno) {
    return puntos < 0 ? `${MENOS_TIPOGRAFICO}${numero}` : numero;
  }
  if (puntos > 0) return `+${numero}`;
  if (puntos < 0) return `${MENOS_TIPOGRAFICO}${numero}`;
  return numero;
}

/** Atajo para movimientos de puntos (`+45` / `−200`). */
export function formatearPuntosConSigno(puntos: number): string {
  return formatearPuntos(puntos, { conSigno: true });
}

/** Cantidad de recolecciones con su sustantivo concordado. */
export function formatearRecolecciones(cantidad: number): string {
  if (!Number.isFinite(cantidad)) return '—';
  const numero = formatearNumero(cantidad, { maximumFractionDigits: 0 });
  return `${numero} ${cantidad === 1 ? 'recolección' : 'recolecciones'}`;
}

const FORMATO_FECHA = new Intl.DateTimeFormat(LOCALIZACION, {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

/**
 * Fecha ISO-8601 a `dd/mm/aaaa` en la zona horaria local.
 * Si la cadena no es una fecha válida, devuelve una raya.
 */
export function formatearFecha(fecha: string | Date): string {
  const objeto = fecha instanceof Date ? fecha : new Date(fecha);
  if (Number.isNaN(objeto.getTime())) return '—';
  return FORMATO_FECHA.format(objeto);
}
