import { Order } from '../../domain/entities/Order.js';
import { OrderItem } from '../../domain/entities/OrderItem.js';
import { DatabaseConnection } from '../database/sqlite.js';
import { createLogger } from '../../shared/utils/logger.js';

const logger = createLogger('OrderRepository');

export const OrderRepository = {
  create: async (order) => {
    logger.info(`Creating order for user ID: ${order.userId}`);
    const orderSql = `
      INSERT INTO orders (user_id, total_amount, status, customer_name, customer_phone, delivery_address, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `;
    const orderParams = [
      order.userId,
      order.totalAmount,
      order.status,
      order.customerName,
      order.customerPhone,
      order.deliveryAddress,
      order.notes,
    ];

    const { lastID } = await DatabaseConnection.run(orderSql, orderParams);

    // Insert order items
    const itemSql = `
      INSERT INTO order_items (order_id, product_id, quantity, unit_price, subtotal)
      VALUES (?, ?, ?, ?, ?)
    `;
    await Promise.all(
      order.orderItems.map(item =>
        DatabaseConnection.run(itemSql, [
          lastID,
          item.productId,
          item.quantity,
          item.unitPrice,
          item.subtotal,
        ])
      )
    );

    return lastID;
  },

  findById: async (id) => {
    logger.info(`Finding order by ID: ${id}`);
    const orderSql = `SELECT * FROM orders WHERE id = ?`;
    const orderData = await DatabaseConnection.get(orderSql, [id]);
    if (!orderData) return null;

    const itemsSql = `SELECT * FROM order_items WHERE order_id = ?`;
    const itemsData = await DatabaseConnection.query(itemsSql, [id]);
    const order = Order.fromPersistence(orderData);
    order.orderItems = itemsData.map(OrderItem.fromPersistence);
    return order;
  },

  findByUser: async (userId, { page, limit }) => {
    logger.info(`Finding orders for user ID: ${userId}`);
    const offset = (page - 1) * limit;
    let sql = `SELECT * FROM orders WHERE user_id = ?`;
    const params = [userId];
    
    sql += ` ORDER BY created_at DESC LIMIT ? OFFSET ?`;
    params.push(limit, offset);

    const countQuery = `SELECT COUNT(*) AS total FROM orders WHERE user_id = ?`;
    const [ordersData, totalResult] = await Promise.all([
      DatabaseConnection.query(sql, params),
      DatabaseConnection.query(countQuery, [userId]),
    ]);

    const orders = await Promise.all(
      ordersData.map(async (data) => {
        const order = Order.fromPersistence(data);
        const itemsSql = `SELECT * FROM order_items WHERE order_id = ?`;
        const itemsData = await DatabaseConnection.query(itemsSql, [order.id]);
        order.orderItems = itemsData.map(OrderItem.fromPersistence);
        return order;
      })
    );

    return { data: orders, total: totalResult[0].total };
  },

  findAll: async ({ page, limit }) => {
    logger.info(`Finding all orders: page=${page}, limit=${limit}`);
    const offset = (page - 1) * limit;
    const sql = `SELECT * FROM orders ORDER BY created_at DESC LIMIT ? OFFSET ?`;
    const params = [limit, offset];
    const countQuery = `SELECT COUNT(*) AS total FROM orders`;
    const [ordersData, totalResult] = await Promise.all([
      DatabaseConnection.query(sql, params),
      DatabaseConnection.query(countQuery),
    ]);
    const orders = await Promise.all(
      ordersData.map(async (data) => {
        const order = Order.fromPersistence(data);
        const itemsSql = `SELECT * FROM order_items WHERE order_id = ?`;
        const itemsData = await DatabaseConnection.query(itemsSql, [order.id]);
        order.orderItems = itemsData.map(OrderItem.fromPersistence);
        return order;
      })
    );

    return { data: orders, total: totalResult[0].total };
  },

  update: async (id, { status }) => {
    logger.info(`Updating order ID: ${id}`);
    const sql = `
      UPDATE orders 
      SET status = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `;
    await DatabaseConnection.run(sql, [status, id]);
    return await OrderRepository.findById(id);
  },

  delete: async (id) => {
    logger.info(`Deleting order ID: ${id}`);
    const sql = `DELETE FROM orders WHERE id = ?`;
    const result = await DatabaseConnection.run(sql, [id]);
    return result.changes > 0;
  },
};

