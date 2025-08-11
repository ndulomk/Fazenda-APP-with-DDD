// src/server.js
import express from 'express';
import cors from 'cors';
import { productRoutes } from './src/presentation/routes/products.js';
import helmet from 'helmet';
import { UserRepositoryInMemory } from './src/infrastructure/repositories/UserRepositoryInMemory.js';
import { UserRepository } from './src/infrastructure/repositories/UserRepository.js';
import { UserService } from './src/domain/services/UserService.js';
import { UserController } from './src/application/controllers/UserController.js';
import { createUserRoutes } from './src/presentation/routes/userRoutes.js';
import { OrderRepository } from './src/infrastructure/repositories/OrderRepository.js';
import { OrderService } from './src/domain/services/OrderService.js';
import { OrderController } from './src/application/controllers/OrderController.js';
import { createOrderRoutes } from './src/presentation/routes/orderRoutes.js';
import { CartRepository } from './src/infrastructure/repositories/CartRepository.js';
import { CartService } from './src/domain/services/CartService.js';
import { CartController } from './src/application/controllers/CartController.js';
import { createCartRoutes } from './src/presentation/routes/cartRoutes.js';
import { ProductRepository } from './src/infrastructure/repositories/ProductRepository.js';
import { errorHandler } from './src/application/middlewares/errorHandler.js';
import { DatabaseConnection } from './src/infrastructure/database/sqlite.js';
import { BulkUserService } from './bulkUserService.js';
import { fileURLToPath } from 'url';
import fs from 'fs';
import path from 'path';
import winston from 'winston';
import DailyRotateFile from 'winston-daily-rotate-file';
import debug from 'debug';
import promClient from 'prom-client';
import si from 'systeminformation';
import { WebSocketServer } from 'ws';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';

const mode = process.env.NODE_ENV || 'development';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const log = debug('app:main');

const collectDefaultMetrics = promClient.collectDefaultMetrics;
collectDefaultMetrics({ timeout: 5000 });

const httpRequestDuration = new promClient.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status_code'],
});

const bulkUsersCreated = new promClient.Counter({
  name: 'bulk_users_created_total',
  help: 'Total number of users created in bulk operations',
  labelNames: ['status'],
});

const customConsoleFormat = winston.format.printf(({ level, message, timestamp, ...meta }) => {
  const status = meta.status || '';
  let statusColor = 'reset';
  if (status) {
    if (status >= 200 && status < 300) statusColor = 'greenBright';
    else if (status >= 300 && status < 400) statusColor = 'yellowBright';
    else if (status >= 400) statusColor = 'redBright';
  }

  const colors = {
    info: '\x1b[36m',
    error: '\x1b[31m',
    warn: '\x1b[33m',
    greenBright: '\x1b[92m',
    yellowBright: '\x1b[93m',
    redBright: '\x1b[91m',
    reset: '\x1b[0m',
  };

  const formattedStatus = status ? `${colors[statusColor]}[${status}]${colors.reset}` : '';
  const formattedLevel = `${colors[level.toLowerCase()]}${level.toUpperCase()}${colors.reset}`;
  const formattedMessage = `${message}${meta.method ? ` ${meta.method} ${meta.url}` : ''}`;
  const metaString = Object.keys(meta).length > 3 ? '' : JSON.stringify(meta, null, 2);

  return `${colors.reset}[${timestamp}] ${formattedLevel}: ${formattedStatus} ${formattedMessage} ${metaString}`;
});

const httpLogger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize({ all: true }),
        customConsoleFormat
      ),
    }),
    new DailyRotateFile({
      filename: path.join(__dirname, 'logs', 'http-access-%DATE%.log'),
      datePattern: 'YYYY-MM-DD',
      maxSize: '20m',
      maxFiles: '14d',
      zippedArchive: true,
    }),
  ],
});

const appLogger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize({ all: true }),
        customConsoleFormat
      ),
    }),
    new DailyRotateFile({
      filename: path.join(__dirname, 'logs', 'application-%DATE%.log'),
      datePattern: 'YYYY-MM-DD',
      maxSize: '20m',
      maxFiles: '14d',
      zippedArchive: true,
    }),
  ],
});

fs.mkdirSync(path.join(__dirname, 'logs'), { recursive: true });
fs.mkdirSync(path.join(__dirname, 'data'), { recursive: true });

const requestLogger = (req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = (Date.now() - start) / 1000;
    httpLogger.info('HTTP Request', {
      method: req.method,
      url: req.url,
      status: res.statusCode,
      response_time: `${duration}s`,
      ip: req.ip,
      user_agent: req.get('user-agent'),
    });
    httpRequestDuration.labels(req.method, req.path, res.statusCode).observe(duration);
  });
  next();
};

const app = express();
app.use(express.json({ limit: '10mb' }));
app.use(cookieParser());
const allowedOrigins = [
  'http://localhost:5173', 
  'http://localhost:5173', 
];

// CORS configuration
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true, // Allow cookies and credentials
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'], 
    allowedHeaders: ['Content-Type', 'Authorization'], 
  })
);

app.use(express.urlencoded({ extended: true }));
const uploadsDir = path.resolve(process.cwd(), 'uploads');
app.use('/static', express.static(uploadsDir));

app.use(morgan('dev'));
app.use((req, res, next) => {
  if (req.path === '/monitor') {
    helmet.contentSecurityPolicy({
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'"],
        scriptSrcAttr: ["'unsafe-inline'"],
        connectSrc: ["'self'", 'ws://localhost:8080'],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'"],
        fontSrc: ["'self'"],
        objectSrc: ["'none'"],
        upgradeInsecureRequests: [],
      },
    })(req, res, next);
  } else {
    helmet()(req, res, next);
  }
});
app.use(requestLogger);

app.use('/api/products', productRoutes);

const DIContainer = {
  userRepository: mode === 'test' ? UserRepositoryInMemory : UserRepository,
  userService: UserService(UserRepository, OrderRepository),
  userController: UserController(UserService(UserRepository, OrderRepository)),
  orderRepository: OrderRepository,
  orderService: OrderService(OrderRepository, ProductRepository, CartRepository),
  orderController: OrderController(OrderService(OrderRepository, ProductRepository, CartRepository)),
  cartRepository: CartRepository,
  cartService: CartService(CartRepository, ProductRepository),
  cartController: CartController(CartService(CartRepository, ProductRepository)),
  bulkUserService: BulkUserService,
};

app.use('/api/users', createUserRoutes(DIContainer.userController));
app.use('/api/orders', createOrderRoutes(DIContainer.orderController));
app.use('/api/cart', createCartRoutes(DIContainer.cartController));

const wss = new WebSocketServer({ port: 8080 });

wss.on('connection', (ws) => {
  ws.on('message', async (message) => {
    try {
      const { count, batchSize } = JSON.parse(message);
      if (!Number.isInteger(count) || count <= 0) {
        ws.send(JSON.stringify({ type: 'error', message: 'Count must be an integer between 1 and 50000' }));
        return;
      }
      if (!Number.isInteger(batchSize) || batchSize <= 0 || batchSize > count) {
        ws.send(JSON.stringify({ type: 'error', message: 'Batch size must be an integer between 1 and count' }));
        return;
      }

      await DatabaseConnection.initialize();
      appLogger.info('Starting bulk user creation via WebSocket', { count, batchSize });

      DIContainer.bulkUserService.on('progress', ({ progress, created, errors }) => {
        ws.send(JSON.stringify({ type: 'progress', progress, created, errors }));
      });
      DIContainer.bulkUserService.on('start', ({ count }) => {
        ws.send(JSON.stringify({ type: 'start', message: `Starting bulk creation of ${count} users...` }));
      });
      DIContainer.bulkUserService.on('batchError', ({ batch, error }) => {
        ws.send(JSON.stringify({ type: 'batchError', message: `Batch ${batch} failed: ${error.message}` }));
      });
      DIContainer.bulkUserService.on('complete', ({ created, errors, duration }) => {
        ws.send(JSON.stringify({ type: 'complete', created, errors, duration }));
      });
      DIContainer.bulkUserService.on('metrics', ({ cpu, memoryUsed, memoryTotal, totalUsers }) => {
        ws.send(JSON.stringify({ type: 'metrics', cpu, memoryUsed, memoryTotal, totalUsers }));
      });

      const result = await DIContainer.bulkUserService.createBulkUsers(count, batchSize);
      appLogger.info('Bulk user creation completed', { ...result });
    } catch (error) {
      ws.send(JSON.stringify({ type: 'error', message: error.message }));
      appLogger.error('Bulk user creation failed', { error: error.message, stack: error.stack });
    } finally {
      await DatabaseConnection.close();
    }
  });
});

// app.get('/monitor', (req, res) => {
//   res.sendFile(path.join(__dirname, 'public', 'client', 'dist', 'index.html'));
// });

app.use(express.static(path.join(__dirname, 'public', 'client', 'dist')));

app.post('/api/bulk/users', async (req, res) => {
  const start = Date.now();
  try {
    const { count = 1000, batchSize = 1000 } = req.body;
    if (!Number.isInteger(count) || count <= 0) {
      return res.status(400).json({ error: 'Count must be an integer between 1 and 50000' });
    }
    if (!Number.isInteger(batchSize) || batchSize <= 0 || batchSize > count) {
      return res.status(400).json({ error: 'Batch size must be an integer between 1 and count' });
    }

    await DatabaseConnection.initialize();
    appLogger.info('Starting bulk user creation', { count, batchSize });

    const result = await DIContainer.bulkUserService.createBulkUsers(count, batchSize);
    bulkUsersCreated.labels('success').inc(result.created);
    bulkUsersCreated.labels('error').inc(result.errors);

    const duration = (Date.now() - start) / 1000;
    appLogger.info('Bulk user creation completed', { ...result, duration });

    res.json({ message: 'Bulk user creation completed', ...result });
  } catch (error) {
    bulkUsersCreated.labels('error').inc(req.body.count || 0);
    appLogger.error('Bulk user creation failed', { error: error.message, stack: error.stack });
    res.status(500).json({ error: error.message });
  } finally {
    await DatabaseConnection.close();
  }
});

app.post('/api/bulk/users/pattern', async (req, res) => {
  try {
    const { baseCount = 1000, patterns } = req.body;
    if (!patterns || !Array.isArray(patterns)) {
      return res.status(400).json({ error: 'Patterns array is required' });
    }

    await DatabaseConnection.initialize();
    appLogger.info('Starting pattern-based user creation', { baseCount, patterns: patterns.length });

    const result = await DIContainer.bulkUserService.createPatternUsers(baseCount, patterns);
    appLogger.info('Pattern-based user creation completed', { results: result.length });

    res.json({ message: 'Pattern-based user creation completed', results: result });
  } catch (error) {
    appLogger.error('Pattern-based user creation failed', { error: error.message, stack: error.stack });
    res.status(500).json({ error: error.message });
  } finally {
    await DatabaseConnection.close();
  }
});

app.get('/api/stats/users', async (req, res) => {
  try {
    await DatabaseConnection.initialize();
    const stats = await DIContainer.bulkUserService.getUserStats();
    res.json({ totalUsers: stats });
  } catch (error) {
    appLogger.error('Failed to get user stats', { error: error.message, stack: error.stack });
    res.status(500).json({ error: error.message });
  } finally {
    await DatabaseConnection.close();
  }
});

app.get('/metrics', async (req, res) => {
  try {
    const [cpu, mem, dbStats] = await Promise.all([
      si.currentLoad(),
      si.mem(),
      DatabaseConnection.query('SELECT COUNT(*) as totalUsers FROM users'),
    ]);
    res.set('Content-Type', promClient.register.contentType);
    res.end(
      await promClient.register.metrics() +
        `\n# Custom Metrics\napp_cpu_usage_percent ${cpu.currentLoad}\napp_memory_used_mb ${(mem.used / 1024 / 1024).toFixed(2)}\napp_total_users ${dbStats[0].totalUsers}`
    );
  } catch (error) {
    res.status(500).end('Error collecting metrics');
  }
});

app.get('/api', (req, res) => {
  res.json({
    message: 'Bem vindo à API',
    endpoints: {
      users: '/api/users',
      orders: '/api/orders',
      cart: '/api/cart',
      products: '/api/products',
      bulkUsers: '/api/bulk/users',
      bulkPattern: '/api/bulk/users/pattern',
      stats: '/api/stats/users',
      metrics: '/metrics',
      monitor: '/monitor',
    },
  });
});

app.use(errorHandler);

const startServer = async () => {
  try {
    await DatabaseConnection.initialize();
    appLogger.info('Database connection established');

    const adminEmail = 'admin@fazenda.com';
    const existingAdmin = await DIContainer.userRepository.findByEmail(adminEmail);
    if (!existingAdmin) {
      await DIContainer.userService.createUser({
        name: 'Admin User',
        email: adminEmail,
        password: 'admin123456',
        role: 'admin',
      });
      appLogger.info('Admin user created', { email: adminEmail });
    }
    

    const userCount = await DIContainer.bulkUserService.getUserStats();
    appLogger.info('Current user count', { count: userCount });

    const PORT = 3000;
    app.listen(PORT, () => {
      appLogger.info(`Server running on port ${PORT}`);
      console.log(`
Server Status
================
 API: http://localhost:${PORT}/api
Users: ${userCount} registered
Bulk Operations: Available
Logs: ./src/logs/
Database: SQLite (./data/)

Endpoints:
• POST /api/users/register - Register user
• POST /api/users/login - Login user
• POST /api/orders - Create order
• GET /api/orders/:id - Get order
• GET /api/orders - Get user orders
• PATCH /api/orders/:id/status - Update order status
• DELETE /api/orders/:id - Delete order
• POST /api/cart/add - Add to cart
• GET /api/cart - Get cart
• PUT /api/cart/items/:itemId - Update cart item
• DELETE /api/cart/items/:itemId - Remove from cart
• DELETE /api/cart - Clear cart
• POST /api/bulk/users - Create bulk users
• POST /api/bulk/users/pattern - Create with patterns
• GET /api/stats/users - Get user statistics
• GET /metrics - System metrics
• GET /monitor - Monitor bulk creation

Valid Roles: customer, admin
      `);
    });
  } catch (err) {
    appLogger.error('Failed to start server', { error: err.message, stack: err.stack });
    process.exit(1);
  }
};

process.on('SIGTERM', async () => {
  appLogger.info('SIGTERM received, shutting down gracefully');
  await DatabaseConnection.close();
  process.exit(0);
});

process.on('SIGINT', async () => {
  appLogger.info('SIGINT received, shutting down gracefully');
  await DatabaseConnection.close();
  process.exit(0);
});

startServer();

export { app, DIContainer };