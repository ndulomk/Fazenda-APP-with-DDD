import express from 'express';
import { authMiddleware } from '../../application/middlewares/auth.js';

const router = express.Router();

export const createOrderRoutes = (orderController) => {
  router.post('/', authMiddleware, orderController.createOrder);
  router.get('/all', authMiddleware, orderController.getAllOrders);
  router.get('/:id', authMiddleware, orderController.getOrder);
  router.get('/', authMiddleware, orderController.getUserOrders);
  router.patch('/:id/status', authMiddleware, orderController.updateOrderStatus);
  router.delete('/:id', authMiddleware, orderController.deleteOrder);

  router.get('/:id/invoice', authMiddleware, orderController.downloadInvoice);
  return router;
};