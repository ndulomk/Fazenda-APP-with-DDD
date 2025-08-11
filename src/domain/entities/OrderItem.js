import { ValidationException } from '../../shared/exceptions/DomainException.js';
import { createLogger } from '../../shared/utils/logger.js';

const logger = createLogger('OrderItem');

export class OrderItem {
  constructor({ id, orderId, productId, quantity, unitPrice, subtotal }) {
    this.id = id;
    this.orderId = orderId;
    this.productId = productId;
    this.quantity = quantity;
    this.unitPrice = unitPrice;
    this.subtotal = subtotal;
  }

  static create({ productId, quantity, unitPrice }) {
    logger.info(`Creating order item for product ID: ${productId}`);
    if (!productId) throw new ValidationException('Product ID is required');
    if (!quantity || quantity < 1) throw new ValidationException('Quantity must be at least 1');
    if (!unitPrice || unitPrice < 0) throw new ValidationException('Valid unit price is required');

    const subtotal = quantity * unitPrice;
    return new OrderItem({
      productId,
      quantity,
      unitPrice,
      subtotal,
    });
  }

  static fromPersistence(data) {
    logger.info(`Creating order item from persistence: ${data.id}`);
    return new OrderItem({
      id: data.id,
      orderId: data.order_id,
      productId: data.product_id,
      quantity: data.quantity,
      unitPrice: parseFloat(data.unit_price),
      subtotal: parseFloat(data.subtotal),
    });
  }
}