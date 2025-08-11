import bcrypt from 'bcrypt';
import { createLogger } from '../../shared/utils/logger.js';

const logger = createLogger('PasswordBcrypt');

export class Password {
  constructor(password) {
    // DEBUG: verificar o que está sendo passado para o construtor
    console.log('PASSWORD DEBUG - Constructor called with:', {
      password: password ? 'EXISTS' : 'UNDEFINED/NULL',
      passwordType: typeof password,
      passwordLength: password ? password.length : 0
    });
    
    this.password = password;
  }

  static async create(password) {
    logger.info('Creating password hash (bcrypt)');
    
    const hash = await bcrypt.hash(password, 10);
    return new Password(hash);
  }

  static async fromHash(hash) {
    logger.info('Creating Password instance from hash');
    
    // DEBUG: verificar o que está sendo passado para fromHash
    console.log('PASSWORD DEBUG - fromHash called with:', {
      hash: hash ? 'EXISTS' : 'UNDEFINED/NULL',
      hashType: typeof hash,
      hashLength: hash ? hash.length : 0,
      hashPreview: hash ? hash.substring(0, 10) + '...' : 'N/A'
    });
  
    
    return new Password(hash);
  }

  static getValue(password) {
    return password.password;
  }

  async compare(plainPassword) {
    logger.info('Comparing password (bcrypt)');
    
    if (!plainPassword || !this.password) {
      throw new Error('Both plain password and hash are required for comparison');
    }
    
    return await bcrypt.compare(plainPassword, this.password);
  }

  getValue() {
    return this.password;
  }
}