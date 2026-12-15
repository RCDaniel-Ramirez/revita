/**
 * Error de dominio: representa una violación de una regla de negocio.
 * No depende de Express ni de Prisma (regla de dependencia de Clean Architecture).
 * El statusCode permite que la capa de presentación lo traduzca a HTTP
 * sin que el dominio conozca el protocolo.
 */
export class DomainError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number = 400,
  ) {
    super(message);
    this.name = 'DomainError';
  }
}
