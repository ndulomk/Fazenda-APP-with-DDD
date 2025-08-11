import { ValidationException } from '../../shared/exceptions/DomainException.js';
import { createLogger } from '../../shared/utils/logger.js';
import { OrderItem } from "./OrderItem.js"
const logger = createLogger('Order');

export class Order {
  constructor({ id, userId, totalAmount, status, customerName, customerPhone, deliveryAddress, notes, orderItems, createdAt, updatedAt }) {
    this.id = id;
    this.userId = userId;
    this.totalAmount = totalAmount;
    this.status = status || 'pending';
    this.customerName = customerName;
    this.customerPhone = customerPhone;
    this.deliveryAddress = deliveryAddress;
    this.notes = notes;
    this.orderItems = orderItems || [];
    this.createdAt = createdAt || new Date().toISOString();
    this.updatedAt = updatedAt || new Date().toISOString();
  }

  static create({ userId, totalAmount, customerName, customerPhone, deliveryAddress, notes, orderItems }) {
    logger.info(`Creating order for user ID: ${userId}`);
    if (!userId) throw new ValidationException('User ID is required');
    if (!totalAmount || totalAmount < 0) throw new ValidationException('Valid total amount is required');
    if (!customerName) throw new ValidationException('Customer name is required');
    if (!customerPhone) throw new ValidationException('Customer phone is required');
    if (!orderItems || !orderItems.length) throw new ValidationException('At least one order item is required');

    return new Order({
      userId,
      totalAmount,
      customerName,
      customerPhone,
      deliveryAddress,
      notes,
      orderItems: orderItems.map(item => OrderItem.create(item)),
    });
  }

  static fromPersistence(data) {
    logger.info(`Creating order from persistence: ${data.id}`);
    return new Order({
      id: data.id,
      userId: data.user_id,
      totalAmount: parseFloat(data.total_amount),
      status: data.status,
      customerName: data.customer_name,
      customerPhone: data.customer_phone,
      deliveryAddress: data.delivery_address,
      notes: data.notes,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    });
  }

  addItem(item) {
    this.orderItems.push(OrderItem.create(item));
    this.totalAmount = this.orderItems.reduce((sum, item) => sum + item.subtotal, 0);
    this.updatedAt = new Date().toISOString();
  }

  updateStatus(status) {
    const validStatuses = ['pending', 'confirmed', 'completed', 'cancelled'];
    if (!validStatuses.includes(status)) {
      throw new ValidationException('Invalid order status');
    }
    this.status = status;
    this.updatedAt = new Date().toISOString();
  }
}