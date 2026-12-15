/**
 * Puerto: contrato de hash de contraseñas (RNF01).
 * El dominio y los casos de uso dependen de esta interfaz, no de bcrypt.
 * Así se puede cambiar el algoritmo o inyectar un mock en pruebas (RNF11).
 */
export interface IHasher {
  hash(plainPassword: string): Promise<string>;
  compare(plainPassword: string, hashedPassword: string): Promise<boolean>;
}
