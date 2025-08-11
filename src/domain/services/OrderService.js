import { Order } from '../entities/Order.js';
import { OrderItem } from '../entities/OrderItem.js';
import { ValidationException, NotFoundException } from '../../shared/exceptions/DomainException.js';
import { createLogger } from '../../shared/utils/logger.js';
import { get } from 'systeminformation';
import PDFDocument from 'pdfkit';
import fs from 'fs';

const logger = createLogger('OrderService');

export const OrderService = (orderRepository, productRepository) => ({
  createOrder: async (orderData, userId) => {
    logger.info(`Creating order for user ID: ${userId}`);
    
    // Validate products
    const orderItems = await Promise.all(
      orderData.orderItems.map(async (item) => {
        const product = await productRepository.findById(item.productId);
        if (!product) throw new NotFoundException('Product');
        if (product.stock_quantity < item.quantity) {
          throw new ValidationException(`Insufficient stock for product ID: ${item.productId}`);
        }
        return OrderItem.create({
          productId: item.productId,
          quantity: item.quantity,
          unitPrice: product.price,
        });
      })
    );

    const totalAmount = orderItems.reduce((sum, item) => sum + item.subtotal, 0);
    const order = Order.create({
      userId,
      totalAmount,
      customerName: orderData.customerName,
      customerPhone: orderData.customerPhone,
      deliveryAddress: orderData.deliveryAddress,
      notes: orderData.notes,
      orderItems,
    });

    // Update stock quantities
    await Promise.all(
      orderItems.map(item =>
        productRepository.updateStock(item.productId, -item.quantity)
      )
    );

    await orderRepository.create(order);
    return order;
  },

  getOrders: async ({ page = 1, limit = 10 }) => {
    logger.info(`Fetching orders with page: ${page}, limit: ${limit}`);
    const { data, total } = await orderRepository.findAll({ page, limit });
    const totalPages = Math.ceil(total / limit);
    return { data, total, pagination: { page, totalPages } };
  },

  getOrderById: async (id, userId) => {
    logger.info(`Fetching order ID: ${id} for user ID: ${userId}`);
    const order = await orderRepository.findById(id);
    if (!order) throw new NotFoundException('Order');
    if (order.userId !== userId && userId !== 'admin') {
      throw new ValidationException('Unauthorized access to order');
    }
    return order;
  },

  getOrdersByUser: async (userId, { page = 1, limit = 10 }) => {
    logger.info(`Fetching orders for user ID: ${userId}, page: ${page}, limit: ${limit}`);
    const { data, total } = await orderRepository.findByUser(userId, { page, limit });
    const totalPages = Math.ceil(total / limit);
    return { data, total, pagination: { page, totalPages, limit } };
  },

  updateOrderStatus: async (id, status, userId) => {
    logger.info(`Updating order ID: ${id} status to: ${status}`);
    const order = await orderRepository.findById(id);
    if (!order) throw new NotFoundException('Order');
    if (order.userId !== userId && userId !== 'admin') {
      throw new ValidationException('Unauthorized access to order');
    }
    order.updateStatus(status);
    return await orderRepository.update(id, { status });
  },

  deleteOrder: async (id, userId) => {
    logger.info(`Deleting order ID: ${id} for user ID: ${userId}`);
    const order = await orderRepository.findById(id);
    if (!order) throw new NotFoundException('Order');
    if (order.userId !== userId && userId !== 'admin') {
      throw new ValidationException('Unauthorized access to order');
    }
    return await orderRepository.delete(id);
  },
  generateInvoicePdf: async (orderId, userId) => {
    logger.info(`Generating invoice PDF for order ID: ${orderId}`);
    const order = await orderRepository.findById(orderId);
    if (!order) throw new NotFoundException('Order');
    if (order.userId !== userId && userId !== 'admin') {
      throw new ValidationException('Unauthorized access to order');
    }

    // Criação do PDF em memória (Buffer)
    const doc = new PDFDocument();
    let buffers = [];
    doc.on('data', buffers.push.bind(buffers));
    doc.on('end', () => {});

    // Cabeçalho
    doc.fontSize(20).text('Recibo de Pedido', { align: 'center' });
    doc.moveDown();
    doc.fontSize(12).text(`Pedido #${order.id}`);
    doc.text(`Cliente: ${order.customerName}`);
    doc.text(`Telefone: ${order.customerPhone}`);
    doc.text(`Endereço: ${order.deliveryAddress}`);
    doc.text(`Data: ${order.createdAt || new Date().toLocaleString()}`);
    doc.moveDown();

    // Itens do pedido
    doc.fontSize(14).text('Itens:', { underline: true });
    order.orderItems.forEach(item => {
      doc.fontSize(12).text(
        `- ${item.productName || item.productId} x${item.quantity} - R$ ${(item.unitPrice).toFixed(2)}`
      );
    });
    doc.moveDown();

    // Total
    doc.fontSize(14).text(`Total: R$ ${(order.totalAmount).toFixed(2)}`, { align: 'right' });

    doc.end();

    // Retorna o Buffer do PDF
    return new Promise((resolve, reject) => {
      doc.on('end', () => {
        const pdfBuffer = Buffer.concat(buffers);
        resolve(pdfBuffer);
      });
      doc.on('error', reject);
    });
  },

});