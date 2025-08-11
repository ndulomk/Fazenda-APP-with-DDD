import { asyncHandler } from '../middlewares/asyncHandler.js';
import { createLogger } from '../../shared/utils/logger.js';

const logger = createLogger('OrderController');

export const OrderController = (orderService) => ({
  createOrder: asyncHandler(async (req, res) => {
    const userId = req.user.id;
    const orderData = req.body;
    logger.info(`Creating order for user ID: ${userId}`);
    const order = await orderService.createOrder(orderData, userId);
    res.status(201).json({
      status: 'success',
      message: 'Order created successfully.',
      data: {
        id: order.id,
        userId: order.userId,
        totalAmount: order.totalAmount,
        status: order.status,
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        deliveryAddress: order.deliveryAddress,
        notes: order.notes,
        orderItems: order.orderItems,
        createdAt: order.createdAt,
      },
    });
  }),

  getOrder: asyncHandler(async (req, res) => {
    const { id } = req.params;
    const userId = req.user.role === 'admin' ? 'admin' : req.user.id;
    logger.info(`Fetching order ID: ${id} for user ID: ${userId}`);
    const order = await orderService.getOrderById(id, userId);
    res.status(200).json({
      status: 'success',
      data: {
        id: order.id,
        userId: order.userId,
        totalAmount: order.totalAmount,
        status: order.status,
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        deliveryAddress: order.deliveryAddress,
        notes: order.notes,
        orderItems: order.orderItems,
        createdAt: order.createdAt,
      },
    });
  }),

  getAllOrders: asyncHandler(async (req, res) => {
    const { page = 1, limit = 10 } = req.query;
    logger.info(`Fetching all orders with page: ${page}, limit: ${limit}`);
    const { data, total, pagination } = await orderService.getOrders({ page: parseInt(page), limit: parseInt(limit) });
    res.status(200).json({
      status: 'success',
      data: data.map(order => ({
        id: order.id,
        userId: order.userId,
        totalAmount: order.totalAmount,
        status: order.status,
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        deliveryAddress: order.deliveryAddress,
        notes: order.notes,
        orderItems: order.orderItems,
        createdAt: order.createdAt,
      })),
      total,
      pagination: {
        page: parseInt(page),
        totalPages: Math.ceil(total / limit),
        limit: parseInt(limit),
      },
    });
  }),
  downloadInvoice: asyncHandler(async (req, res) => {
    const { id } = req.params;
    const userId = req.user.role === 'admin' ? 'admin' : req.user.id;
    const pdfBuffer = await orderService.generateInvoicePdf(id, userId);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=recibo-pedido-${id}.pdf`);
    res.send(pdfBuffer);
  }),
  getUserOrders: asyncHandler(async (req, res) => {
    const userId = req.user.role === 'admin' ? 'admin' : req.user.id;
    const { page = 1, limit = 10 } = req.query;
    logger.info(`Fetching orders for user ID: ${userId}`);
    const { data, total, pagination } = await orderService.getOrdersByUser(userId, { page: parseInt(page), limit: parseInt(limit) });
    res.status(200).json({
      status: 'success',
      data: data.map(order => ({
        id: order.id,
        userId: order.userId,
        totalAmount: order.totalAmount,
        status: order.status,
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        deliveryAddress: order.deliveryAddress,
        notes: order.notes,
        orderItems: order.orderItems,
        createdAt: order.createdAt,
      })),
      total,
      pagination,
    });
  }),

  updateOrderStatus: asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    const userId = req.user.role === 'admin' ? 'admin' : req.user.id;
    logger.info(`Updating order ID: ${id} status to: ${status}`);
    const order = await orderService.updateOrderStatus(id, status, userId);
    res.status(200).json({
      status: 'success',
      data: {
        id: order.id,
        userId: order.userId,
        totalAmount: order.totalAmount,
        status: order.status,
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        deliveryAddress: order.deliveryAddress,
        notes: order.notes,
        orderItems: order.orderItems,
        createdAt: order.createdAt,
      },
    });
  }),

  deleteOrder: asyncHandler(async (req, res) => {
    const { id } = req.params;
    const userId = req.user.role === 'admin' ? 'admin' : req.user.id;
    logger.info(`Deleting order ID: ${id} for user ID: ${userId}`);
    const deleted = await orderService.deleteOrder(id, userId);
    if (!deleted) {
      res.status(404);
      throw new Error('Order not found');
    }
    res.status(200).json({ status: 'success', message: 'Order deleted' });
  }),
});