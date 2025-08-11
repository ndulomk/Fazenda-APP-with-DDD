import { CartItem } from '../../domain/entities/CartItem.js';
import { DatabaseConnection } from '../database/sqlite.js';
import { createLogger } from '../../shared/utils/logger.js';

const logger = createLogger('CartRepository');

export const CartRepository = {
  create: async (cartItem) => {
    logger.info(`Creating cart item for user ID: ${cartItem.userId}`);
    const sql = `
      INSERT INTO cart_items (user_id, product_id, quantity)
      VALUES (?, ?, ?)
    `;
    const params = [cartItem.userId, cartItem.productId, cartItem.quantity];
    const result = await DatabaseConnection.run(sql, params);
    return result.lastID;
  },

  findById: async (id) => {
    logger.info(`Finding cart item by ID: ${id}`);
    const sql = `SELECT * FROM cart_items WHERE id = ?`;
    const data = await DatabaseConnection.get(sql, [id]);
    return data ? CartItem.fromPersistence(data) : null;
  },

  findByUser: async (userId) => {
    logger.info(`Finding cart items for user ID: ${userId}`);
    const sql = `SELECT * FROM cart_items WHERE user_id = ?`;
    const data = await DatabaseConnection.query(sql, [userId]);
    return data.map(CartItem.fromPersistence);
  },

  findByUserAndProduct: async (userId, productId) => {
    logger.info(`Finding cart item for user ID: ${userId}, product ID: ${productId}`);
    const sql = `SELECT * FROM cart_items WHERE user_id = ? AND product_id = ?`;
    const data = await DatabaseConnection.get(sql, [userId, productId]);
    return data ? CartItem.fromPersistence(data) : null;
  },

  updateQuantity: async (id, quantity) => {
    logger.info(`Updating cart item ID: ${id} quantity to: ${quantity}`);
    const sql = `
      UPDATE cart_items 
      SET quantity = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `;
    await DatabaseConnection.run(sql, [quantity, id]);
    return await CartRepository.findById(id);
  },

  delete: async (id) => {
    logger.info(`Deleting cart item ID: ${id}`);
    const sql = `DELETE FROM cart_items WHERE id = ?`;
    const result = await DatabaseConnection.run(sql, [id]);
    return result.changes > 0;
  },

  clear: async (userId) => {
    logger.info(`Clearing cart for user ID: ${userId}`);
    const sql = `DELETE FROM cart_items WHERE user_id = ?`;
    const result = await DatabaseConnection.run(sql, [userId]);
    return result.changes > 0;
  },
};