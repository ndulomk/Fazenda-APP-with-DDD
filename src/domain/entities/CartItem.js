import { ValidationException } from '../../shared/exceptions/DomainException.js';
import { createLogger } from '../../shared/utils/logger.js';

const logger = createLogger('CartItem');

export class CartItem {
  constructor({ id, userId, productId, quantity, createdAt }) {
    this.id = id;
    this.userId = userId;
    this.productId = productId;
    this.quantity = quantity;
    this.createdAt = createdAt || new Date().toISOString();
  }

  static create({ userId, productId, quantity }) {
    logger.info(`Creating cart item for user ID: ${userId}, product ID: ${productId}`);
    if (!userId) throw new ValidationException('User ID is required');
    if (!productId) throw new ValidationException('Product ID is required');
    if (!quantity || quantity < 1) throw new ValidationException('Quantity must be at least 1');

    return new CartItem({ userId, productId, quantity });
  }

  static fromPersistence(data) {
    logger.info(`Creating cart item from persistence: ${data.id}`);
    return new CartItem({
      id: data.id,
      userId: data.user_id,
      productId: data.product_id,
      quantity: data.quantity,
      createdAt: data.created_at,
    });
  }
}