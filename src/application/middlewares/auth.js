import jwt from 'jsonwebtoken';
import { asyncHandler } from '../middlewares/asyncHandler.js';
import { createLogger } from '../../shared/utils/logger.js';
import { UserRepository } from '../../infrastructure/repositories/UserRepository.js';
const logger = createLogger('AuthMiddleware');

const JWT_SECRET = process.env.JWT_SECRET || '5e3a2b6c75d94b3f8a2c879e6af6d087fb4dc3bdfadf1c2340b0c1e92f1e39bc';

export const authMiddleware = asyncHandler(async (req, res, next) => {
  // Suporte tanto a header quanto cookie
  const token =
    req.header('Authorization')?.replace('Bearer ', '') ||
    req.cookies?.token;

  if (!token) {
    logger.warn('No token provided');
    res.status(401);
    throw new Error('Token de acesso requerido');
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);

    const user = await UserRepository.findById(decoded.id);
    if (!user) {
      logger.warn(`User not found for ID: ${decoded.id}`);
      res.status(401);
      throw new Error('Não autorizado, usuário não encontrado');
    }

    req.user = user;
    logger.info(`Usuário autenticado: ${user.email?.getValue?.() || user.email}`);
    next();
  } catch (error) {
    logger.error(`Token inválido: ${error.message}`);
    res.status(401);
    throw new Error('Token inválido ou expirado');
  }
});
