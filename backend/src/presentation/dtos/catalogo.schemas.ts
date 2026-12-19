import { z } from 'zod';

/** Esquemas de entrada de los catálogos de barrios y materiales (RF19). */

const idCatalogo = z.coerce
  .number({ error: 'El identificador no es válido.' })
  .int('El identificador no es válido.')
  .positive('El identificador no es válido.');

export const idCatalogoParamSchema = z.object({ id: idCatalogo });

const nombreBarrio = z
  .string({ error: 'El nombre del barrio es obligatorio.' })
  .trim()
  .min(1, 'El nombre del barrio es obligatorio.')
  .max(100, 'El nombre del barrio no puede superar 100 caracteres.');

export const crearBarrioSchema = z.strictObject({
  nombre: nombreBarrio,
});

export const actualizarBarrioSchema = z
  .strictObject({
    nombre: nombreBarrio.optional(),
  })
  .refine(
    (obj) => obj.nombre !== undefined,
    'Debe indicar el nombre a actualizar.',
  );

const nombreMaterial = z
  .string({ error: 'El nombre del material es obligatorio.' })
  .trim()
  .min(1, 'El nombre del material es obligatorio.')
  .max(80, 'El nombre del material no puede superar 80 caracteres.');

const puntosPorKilo = z.coerce
  .number({ error: 'Los puntos por kilo deben ser un entero positivo válido.' })
  .int('Los puntos por kilo deben ser un entero positivo válido.')
  .positive('Los puntos por kilo deben ser un entero positivo válido.')
  .max(1_000_000, 'Los puntos por kilo deben ser un entero positivo válido.');

export const crearMaterialSchema = z.strictObject({
  nombre: nombreMaterial,
  puntosPorKilo,
});

export const actualizarMaterialSchema = z
  .strictObject({
    nombre: nombreMaterial.optional(),
    puntosPorKilo: puntosPorKilo.optional(),
  })
  .refine(
    (obj) => obj.nombre !== undefined || obj.puntosPorKilo !== undefined,
    'Debe indicar al menos un campo para actualizar el material.',
  );

export const cambiarEstadoCatalogoSchema = z.strictObject({
  activo: z.boolean({ error: 'Debe indicar si el registro está activo.' }),
});

export const listarCatalogoQuerySchema = z.object({
  activo: z
    .enum(['true', 'false'], { error: 'El filtro activo debe ser true o false.' })
    .transform((valor) => valor === 'true')
    .optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
});

export type CrearBarrioDto = z.infer<typeof crearBarrioSchema>;
export type ActualizarBarrioDto = z.infer<typeof actualizarBarrioSchema>;
export type CrearMaterialDto = z.infer<typeof crearMaterialSchema>;
export type ActualizarMaterialDto = z.infer<typeof actualizarMaterialSchema>;
export type ListarCatalogoQueryDto = z.infer<typeof listarCatalogoQuerySchema>;
