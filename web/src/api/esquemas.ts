import { z } from 'zod';

/**
 * Esquemas Zod espejo de los DTOs del backend (`comun`, `auth`, `reporte`, `puntos`).
 * Se usan para validar en cliente antes de enviar, con los mismos mensajes.
 */

export const MENSAJE_PASSWORD_BYTES = 'La contraseña no puede superar 72 bytes.';

const codificador = new TextEncoder();

/** bcrypt solo procesa 72 bytes; `.max(72)` de Zod cuenta caracteres, no bytes UTF-8. */
export const passwordDentroDeBytes = (valor: string): boolean =>
  codificador.encode(valor).length <= 72;

export const correoSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, 'El correo es obligatorio.')
  .max(150, 'El correo es demasiado largo.')
  .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'El correo no tiene un formato válido.');

export const passwordNuevaSchema = z
  .string()
  .min(8, 'La contraseña debe tener al menos 8 caracteres.')
  .max(72, 'La contraseña no puede superar 72 caracteres.')
  .refine(passwordDentroDeBytes, MENSAJE_PASSWORD_BYTES)
  .regex(/[A-Za-z]/, 'La contraseña debe incluir al menos una letra.')
  .regex(/\d/, 'La contraseña debe incluir al menos un número.');

export const telefonoSchema = z
  .string()
  .trim()
  .regex(/^[0-9+\s-]{7,25}$/, 'El teléfono no tiene un formato válido.');

export const nombreSchema = z
  .string()
  .trim()
  .min(2, 'El nombre debe tener al menos 2 caracteres.')
  .max(120, 'El nombre no puede superar 120 caracteres.');

export const barrioIdSchema = z.coerce
  .number({ error: 'El barrio debe ser un identificador válido.' })
  .int('El barrio debe ser un identificador válido.')
  .positive('El barrio debe ser un identificador válido.');

export const registroSchema = z.strictObject({
  nombre: z
    .string()
    .trim()
    .min(2, 'El nombre debe tener al menos 2 caracteres.')
    .max(120, 'El nombre no puede superar 120 caracteres.'),
  correo: correoSchema,
  telefono: telefonoSchema,
  password: passwordNuevaSchema,
  barrioId: z.coerce
    .number({ error: 'El barrio es obligatorio.' })
    .int('El barrio debe ser un identificador válido.')
    .positive('El barrio debe ser un identificador válido.'),
  ciudad: z
    .string()
    .trim()
    .max(120, 'La ciudad no puede superar 120 caracteres.')
    .optional(),
  direccion: z
    .string()
    .trim()
    .max(200, 'La dirección no puede superar 200 caracteres.')
    .optional(),
  aceptaDatos: z
    .boolean({ error: 'Debe indicar si acepta el tratamiento de datos.' })
    .refine((valor) => valor === true, {
      message: 'Debe aceptar el tratamiento de datos personales para registrarse.',
    }),
});

export const loginSchema = z.strictObject({
  correo: correoSchema,
  password: z
    .string()
    .min(1, 'La contraseña es obligatoria.')
    .max(72, 'La contraseña no es válida.')
    .refine(passwordDentroDeBytes, MENSAJE_PASSWORD_BYTES),
});

export const actualizarPerfilSchema = z
  .strictObject({
    nombre: z
      .string()
      .trim()
      .min(2, 'El nombre debe tener al menos 2 caracteres.')
      .max(120, 'El nombre no puede superar 120 caracteres.')
      .optional(),
    telefono: telefonoSchema.optional(),
    barrioId: z.coerce
      .number({ error: 'El barrio debe ser un identificador válido.' })
      .int('El barrio debe ser un identificador válido.')
      .positive('El barrio debe ser un identificador válido.')
      .optional(),
    ciudad: z
      .string()
      .trim()
      .max(120, 'La ciudad no puede superar 120 caracteres.')
      .nullable()
      .optional(),
    direccion: z
      .string()
      .trim()
      .max(200, 'La dirección no puede superar 200 caracteres.')
      .nullable()
      .optional(),
    passwordActual: z
      .string()
      .min(1, 'La contraseña actual es obligatoria.')
      .max(72, 'La contraseña actual no es válida.')
      .refine(passwordDentroDeBytes, MENSAJE_PASSWORD_BYTES)
      .optional(),
    passwordNueva: passwordNuevaSchema.optional(),
  })
  .refine(
    (obj) => !(obj.passwordNueva !== undefined && obj.passwordActual === undefined),
    'Debe indicar la contraseña actual para cambiarla.',
  )
  .refine(
    (obj) => !(obj.passwordActual !== undefined && obj.passwordNueva === undefined),
    'Debe indicar la nueva contraseña.',
  )
  .refine(
    (obj) =>
      obj.nombre !== undefined ||
      obj.telefono !== undefined ||
      obj.barrioId !== undefined ||
      obj.ciudad !== undefined ||
      obj.direccion !== undefined ||
      obj.passwordNueva !== undefined,
    'Debe indicar al menos un campo para actualizar el perfil.',
  );

export const crearReporteSchema = z
  .strictObject({
    materialId: z.coerce
      .number({ error: 'Debe indicar un material válido.' })
      .int('Debe indicar un material válido.')
      .positive('Debe indicar un material válido.'),
    descripcion: z
      .string()
      .trim()
      .max(500, 'La descripción no puede superar 500 caracteres.')
      .optional(),
    direccion: z
      .string()
      .trim()
      .max(200, 'La dirección no puede superar 200 caracteres.')
      .optional(),
    latitud: z.coerce
      .number({ error: 'La latitud no es válida.' })
      .min(-90, 'La latitud debe estar entre -90 y 90.')
      .max(90, 'La latitud debe estar entre -90 y 90.')
      .optional(),
    longitud: z.coerce
      .number({ error: 'La longitud no es válida.' })
      .min(-180, 'La longitud debe estar entre -180 y 180.')
      .max(180, 'La longitud debe estar entre -180 y 180.')
      .optional(),
  })
  .refine(
    (dto) => (dto.latitud === undefined) === (dto.longitud === undefined),
    { message: 'Debe indicar latitud y longitud juntas.', path: ['latitud'] },
  );

export const canjearRecompensaSchema = z.strictObject({
  recompensaId: z.coerce
    .number({ error: 'Debe indicar una recompensa válida.' })
    .int('Debe indicar una recompensa válida.')
    .positive('Debe indicar una recompensa válida.'),
});

export const listarReportesQuerySchema = z.object({
  estado: z.enum(['PENDIENTE', 'RECOGIDO', 'CANCELADO']).optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
});

export const historialPuntosQuerySchema = z.object({
  tipo: z
    .enum(['GANADO', 'CANJEADO'], {
      error: 'El tipo de movimiento debe ser GANADO o CANJEADO.',
    })
    .optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
});

export const registrarRecoleccionSchema = z.strictObject({
  reporteId: z.string().uuid('El reporte no es válido.'),
  pesoKg: z.coerce
    .number({ error: 'El peso registrado debe ser un valor positivo válido.' })
    .positive('El peso registrado debe ser un valor positivo válido.')
    .max(10000, 'El peso registrado debe ser un valor positivo válido.')
    .refine(
      (valor) => Math.abs(Math.round(valor * 100) - valor * 100) <= 1e-6,
      'El peso admite como máximo dos decimales.',
    ),
});

export const listarPendientesQuerySchema = z.object({
  barrioId: z.coerce
    .number({ error: 'El barrio no es válido.' })
    .int('El barrio no es válido.')
    .positive('El barrio no es válido.')
    .optional(),
  materialId: z.coerce
    .number({ error: 'El material no es válido.' })
    .int('El material no es válido.')
    .positive('El material no es válido.')
    .optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
});

/** Administración (RF05, RF06, RF17, RF19). */
export const crearUsuarioInternoSchema = z.strictObject({
  nombre: z
    .string()
    .trim()
    .min(2, 'El nombre debe tener al menos 2 caracteres.')
    .max(120, 'El nombre no puede superar 120 caracteres.'),
  correo: correoSchema,
  telefono: telefonoSchema,
  password: passwordNuevaSchema,
  rol: z.enum(['GESTOR', 'ADMIN'], {
    error: 'El rol debe ser GESTOR o ADMIN.',
  }),
  barrioId: z.coerce
    .number()
    .int('El barrio debe ser un identificador válido.')
    .positive('El barrio debe ser un identificador válido.')
    .optional()
    .nullable(),
});

export const cambiarRolSchema = z.strictObject({
  rol: z.enum(['CIUDADANO', 'GESTOR', 'ADMIN'], {
    error: 'El rol debe ser CIUDADANO, GESTOR o ADMIN.',
  }),
});

export const cambiarEstadoSchema = z.strictObject({
  activo: z.boolean({ error: 'Debe indicar el estado (activo: true o false).' }),
});

const nombreBarrioSchema = z
  .string({ error: 'El nombre del barrio es obligatorio.' })
  .trim()
  .min(1, 'El nombre del barrio es obligatorio.')
  .max(100, 'El nombre del barrio no puede superar 100 caracteres.');

export const crearBarrioSchema = z.strictObject({
  nombre: nombreBarrioSchema,
});

export const actualizarBarrioSchema = z
  .strictObject({
    nombre: nombreBarrioSchema.optional(),
  })
  .refine((obj) => obj.nombre !== undefined, 'Debe indicar el nombre a actualizar.');

const nombreMaterialSchema = z
  .string({ error: 'El nombre del material es obligatorio.' })
  .trim()
  .min(1, 'El nombre del material es obligatorio.')
  .max(80, 'El nombre del material no puede superar 80 caracteres.');

const puntosPorKiloSchema = z.coerce
  .number({ error: 'Los puntos por kilo deben ser un entero positivo válido.' })
  .int('Los puntos por kilo deben ser un entero positivo válido.')
  .positive('Los puntos por kilo deben ser un entero positivo válido.')
  .max(1_000_000, 'Los puntos por kilo deben ser un entero positivo válido.');

export const crearMaterialSchema = z.strictObject({
  nombre: nombreMaterialSchema,
  puntosPorKilo: puntosPorKiloSchema,
});

export const actualizarMaterialSchema = z
  .strictObject({
    nombre: nombreMaterialSchema.optional(),
    puntosPorKilo: puntosPorKiloSchema.optional(),
  })
  .refine(
    (obj) => obj.nombre !== undefined || obj.puntosPorKilo !== undefined,
    'Debe indicar al menos un campo para actualizar el material.',
  );

export const cambiarEstadoCatalogoSchema = z.strictObject({
  activo: z.boolean({ error: 'Debe indicar si el registro está activo.' }),
});

export const crearRecompensaSchema = z.strictObject({
  nombre: z
    .string({ error: 'El nombre de la recompensa es obligatorio.' })
    .trim()
    .min(1, 'El nombre de la recompensa es obligatorio.')
    .max(120, 'El nombre de la recompensa no puede superar 120 caracteres.'),
  descripcion: z
    .string()
    .trim()
    .max(500, 'La descripción no puede superar 500 caracteres.')
    .nullable()
    .optional(),
  costoPuntos: z.coerce
    .number({ error: 'El costo en puntos debe ser un entero positivo válido.' })
    .int('El costo en puntos debe ser un entero positivo válido.')
    .positive('El costo en puntos debe ser un entero positivo válido.')
    .max(1_000_000, 'El costo en puntos debe ser un entero positivo válido.'),
});

export const actualizarRecompensaSchema = z
  .strictObject({
    nombre: z
      .string({ error: 'El nombre de la recompensa es obligatorio.' })
      .trim()
      .min(1, 'El nombre de la recompensa es obligatorio.')
      .max(120, 'El nombre de la recompensa no puede superar 120 caracteres.')
      .optional(),
    descripcion: z
      .string()
      .trim()
      .max(500, 'La descripción no puede superar 500 caracteres.')
      .nullable()
      .optional(),
    costoPuntos: z.coerce
      .number({ error: 'El costo en puntos debe ser un entero positivo válido.' })
      .int('El costo en puntos debe ser un entero positivo válido.')
      .positive('El costo en puntos debe ser un entero positivo válido.')
      .max(1_000_000, 'El costo en puntos debe ser un entero positivo válido.')
      .optional(),
  })
  .refine(
    (obj) => Object.keys(obj).length > 0,
    'Debe indicar al menos un campo para actualizar la recompensa.',
  );

export const cambiarEstadoRecompensaSchema = z.strictObject({
  activo: z.boolean({ error: 'Debe indicar si la recompensa está activa.' }),
});
