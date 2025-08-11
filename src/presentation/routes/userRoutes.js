import express from 'express';
import { authMiddleware } from '../../application/middlewares/auth.js'; 

const router = express.Router();

export const createUserRoutes = (userController) => {
  router.post('/register', userController.register);
  router.post('/login', userController.login);
  router.post('/logout', userController.logout);
  router.get('/me', authMiddleware, userController.getProfile);
  router.put('/:id', authMiddleware, userController.updateUser);
  router.get('/', authMiddleware, userController.getAllUsers);
  router.get('/with-orders', authMiddleware, userController.getUsersWithOrders);
  router.get('/:id', authMiddleware, userController.getUserById);
  router.get("/:id/order", authMiddleware, userController.getOrderByUser)
  router.delete('/:id', authMiddleware, userController.deleteUser);
  return router;
};