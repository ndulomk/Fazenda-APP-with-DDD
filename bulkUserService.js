import { EventEmitter } from 'events';
import { faker } from '@faker-js/faker';
import { UserService } from './src/domain/services/UserService.js';
import { UserRepository } from './src/infrastructure/repositories/UserRepository.js';
import { DatabaseConnection } from './src/infrastructure/database/sqlite.js';
import si from 'systeminformation';

const emitter = new EventEmitter();

export const BulkUserService = {
  on: (event, listener) => emitter.on(event, listener),

  createBulkUsers: async (count = 100000, batchSize = 5000) => {
    console.log(` Starting bulk creation of ${count} users...`);
    emitter.emit('start', { count });
    const startTime = Date.now();
    let created = 0;
    let errors = 0;

    if (batchSize <= 0 || batchSize > count) {
      throw new Error('Batch size must be positive and not exceed total count');
    }

    // Emit initial metrics
    const [cpu, mem, dbStats] = await Promise.all([
      si.currentLoad(),
      si.mem(),
      DatabaseConnection.query('SELECT COUNT(*) as totalUsers FROM users')
    ]);
    emitter.emit('metrics', {
      cpu: cpu.currentLoad,
      memoryUsed: mem.used,
      memoryTotal: mem.total,
      totalUsers: dbStats[0].totalUsers
    });

    for (let i = 0; i < count; i += batchSize) {
      const currentBatchSize = Math.min(batchSize, count - i);
      const batch = [];

      for (let j = 0; j < currentBatchSize; j++) {
        batch.push(BulkUserService.generateRandomUser(i + j + 1));
      }

      await DatabaseConnection.run('BEGIN TRANSACTION');
      try {
        const results = await BulkUserService.processBatch(batch);
        created += results.success;
        errors += results.errors;
        await DatabaseConnection.run('COMMIT');
      } catch (error) {
        await DatabaseConnection.run('ROLLBACK');
        console.error(`Batch ${i / batchSize + 1} failed: ${error.message}`);
        emitter.emit('batchError', { batch: i / batchSize + 1, error });
        errors += batch.length;
      }

      const progress = ((i + currentBatchSize) / count * 100).toFixed(1);
      if (progress % 10 === 0) {
        console.log(`Progress: ${progress}% - Created: ${created}, Errors: ${errors}`);
        emitter.emit('progress', { progress, created, errors });
      }
    }

    const duration = (Date.now() - startTime) / 1000;
    console.log(`Bulk creation completed in ${duration}s`);
    console.log(`Results: ${created} created, ${errors} errors`);
    emitter.emit('complete', { created, errors, duration });

    // Emit final metrics
    const [cpuFinal, memFinal, dbStatsFinal] = await Promise.all([
      si.currentLoad(),
      si.mem(),
      DatabaseConnection.query('SELECT COUNT(*) as totalUsers FROM users')
    ]);
    emitter.emit('metrics', {
      cpu: cpuFinal.currentLoad,
      memoryUsed: memFinal.used,
      memoryTotal: memFinal.total,
      totalUsers: dbStatsFinal[0].totalUsers
    });

    return { created, errors, duration };
  },

  generateRandomUser: (index) => {
    const VALID_ROLES = ['customer', 'admin'];
    const DOMAINS = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'empresa.com'];
    return {
      name: faker.person.fullName(),
      email: `user${index}_${faker.internet.username()}@${DOMAINS[Math.floor(Math.random() * DOMAINS.length)]}`,
      password: 'test123',
      role: VALID_ROLES[Math.floor(Math.random() * 2)],
      phone: `555-${Math.floor(1000000 + Math.random() * 9000000)}`
    };
  },

  processBatch: async (usersBatch) => {
    const userService = UserService(UserRepository);
    try {
      await userService.createUser(usersBatch);
      return { success: usersBatch.length, errors: 0 };
    } catch (error) {
      console.warn(`Batch failed: ${error.message}`);
      return { success: 0, errors: usersBatch.length };
    }
  },

  getUserStats: async () => {
    const userService = UserService(UserRepository);
    const stats = await userService.getAllUsers({ page: 1, limit: 1 });
    console.log(`Current users in database: ${stats.total}`);
    return stats.total;
  }
};


// await BulkUserService.createBulkUsers()
