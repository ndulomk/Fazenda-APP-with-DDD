import { DatabaseConnection } from './src/infrastructure/database/sqlite.js';
import { BulkUserService } from './bulkUserService.js';
import si from 'systeminformation';
import winston from 'winston';
import { fileURLToPath } from 'url';
import path from 'path';
import fs from 'fs';
import readline from 'readline';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

fs.mkdirSync(path.join(__dirname, 'logs'), { recursive: true });
fs.mkdirSync(path.join(__dirname, 'data'), { recursive: true });

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.errors({ stack: true }),
    winston.format.printf(({ level, message, timestamp, ...meta }) => {
      const colors = {
        info: '\x1b[36m',
        error: '\x1b[31m',
        warn: '\x1b[33m',
        reset: '\x1b[0m'
      };
      const formattedLevel = `${colors[level.toLowerCase()]}${level.toUpperCase()}${colors.reset}`;
      const metaString = Object.keys(meta).length ? JSON.stringify(meta, null, 2) : '';
      return `${colors.reset}[${timestamp}] ${formattedLevel}: ${message} ${metaString}`;
    })
  ),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({
      filename: path.join(__dirname, 'logs', 'bulk-create-%DATE%.log'),
      datePattern: 'YYYY-MM-DD',
      maxSize: '20m',
      maxFiles: '14d',
      zippedArchive: true
    })
  ]
});

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

const askQuestion = (question) => {
  return new Promise((resolve) => rl.question(question, resolve));
};

const displaySystemMetrics = async () => {
  try {
    const [cpu, mem, dbStats] = await Promise.all([
      si.currentLoad(),
      si.mem(),
      DatabaseConnection.query('SELECT COUNT(*) as totalUsers FROM users')
    ]);
    console.log(`\n System Metrics:`);
    console.log(`- CPU Usage: ${cpu.currentLoad.toFixed(2)}%`);
    console.log(`- Memory Used: ${(mem.used / 1024 / 1024).toFixed(2)} MB / ${(mem.total / 1024 / 1024).toFixed(2)} MB`);
    console.log(`- Total Users: ${dbStats[0].totalUsers}`);
  } catch (error) {
    logger.error('Failed to collect system metrics', { error: error.message });
  }
};

const main = async () => {
  try {
    await DatabaseConnection.initialize();
    logger.info('Database connection established');

    const userCount = await BulkUserService.getUserStats();
    logger.info('Current user count', { count: userCount });

    const countInput = await askQuestion('Quantos usuários criar? (padrão: 10000): ') || '10000';
    const batchSizeInput = await askQuestion('Tamanho do lote? (padrão: 1000): ') || '1000';
    const count = parseInt(countInput, 10);
    const batchSize = parseInt(batchSizeInput, 10);

    if (!Number.isInteger(count) || count <= 0) {
      throw new Error('Count must be an integer between 1 and 50000');
    }
    if (!Number.isInteger(batchSize) || batchSize <= 0 || batchSize > count) {
      throw new Error('Batch size must be an integer between 1 and count');
    }

    logger.info('Starting bulk user creation', { count, batchSize });

    await displaySystemMetrics();

    const result = await BulkUserService.createBulkUsers(count, batchSize);

    logger.info('Bulk user creation completed', { ...result });

    await displaySystemMetrics();

    console.log(`\n Bulk Creation Summary:`);
    console.log(`- Created: ${result.created}`);
    console.log(`- Errors: ${result.errors}`);
    console.log(`- Duration: ${result.duration}s`);

  } catch (error) {
    logger.error('Bulk user creation failed', { error: error.message, stack: error.stack });
    console.error(`Error: ${error.message}`);
  } finally {
    await DatabaseConnection.close();
    rl.close();
    process.exit(0);
  }
};

main();