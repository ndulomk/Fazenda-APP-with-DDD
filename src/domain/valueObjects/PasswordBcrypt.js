import bcrypt from 'bcrypt';
import { createLogger } from '../../shared/utils/logger.js';

const logger = createLogger('PasswordBcrypt');

export class Password {
  constructor(password) {
    this.password = password;
  }

  static async create(password) {
    logger.info('Creating password hash (bcrypt)');
    const hash = await bcrypt.hash(password, 10);
    return new Password(hash);
  }

  static async fromHash(hash) {
    logger.info('Creating Password instance from hash');
    return new Password(hash);
  }

  static getValue(password) {
    return password.password;
  }

  async compare(plainPassword) {
    logger.info('Comparing password (bcrypt)');
    return await bcrypt.compare(plainPassword, this.password);
  }
}