/**
 * Puerto: Unidad de Trabajo (Unit of Work).
 * Abstrae la transacción ACID para que los casos de uso no conozcan Prisma (RNF10).
 *
 * TODO: definir el tipo del contexto transaccional (tx) cuando se implemente
 * el adaptador Prisma. Por ahora se usa `unknown` para no filtrar la infraestructura
 * hacia la capa de aplicación.
 */
export interface IUnitOfWork {
  runInTransaction<T>(work: (tx: unknown) => Promise<T>): Promise<T>;
}
