import bcrypt from 'bcryptjs';
import { IHasher } from '../../application/ports/IHasher';

const SALT_ROUNDS = 12;

/** Adaptador bcrypt del puerto IHasher (RNF01). */
export class BcryptHasher implements IHasher {
  async hash(plainPassword: string): Promise<string> {
    return bcrypt.hash(plainPassword, SALT_ROUNDS);
  }

  async compare(plainPassword: string, hashedPassword: string): Promise<boolean> {
    return bcrypt.compare(plainPassword, hashedPassword);
  }
}
