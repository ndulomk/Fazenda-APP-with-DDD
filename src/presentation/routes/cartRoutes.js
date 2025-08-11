import express from 'express';
import { authMiddleware } from '../../application/middlewares/auth.js';

const router = express.Router();

export const createCartRoutes = (cartController) => {
  router.post('/add', authMiddleware, cartController.addToCart);
  router.get('/', authMiddleware, cartController.getCart);
  router.put('/items/:itemId', authMiddleware, cartController.updateCartItem);
  router.delete('/items/:itemId', authMiddleware, cartController.removeFromCart);
  router.delete('/', authMiddleware, cartController.clearCart);
  return router;
};