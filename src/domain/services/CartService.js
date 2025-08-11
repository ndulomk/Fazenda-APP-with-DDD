import { CartItem } from '../entities/CartItem.js';
import { ValidationException, NotFoundException } from '../../shared/exceptions/DomainException.js';
import { createLogger } from '../../shared/utils/logger.js';

const logger = createLogger('CartService');

export const CartService = (cartRepository, productRepository) => ({
  addToCart: async (userId, productId, quantity) => {
    logger.info(`Adding product ID: ${productId} to cart for user ID: ${userId}`);
    const product = await productRepository.findById(productId);
    if (!product) throw new NotFoundException('Product');
    if (product.stock_quantity < quantity) {
      throw new ValidationException(`Insufficient stock for product ID: ${productId}`);
    }

    const existingItem = await cartRepository.findByUserAndProduct(userId, productId);
    if (existingItem) {
      const newQuantity = existingItem.quantity + quantity;
      if (product.stock_quantity < newQuantity) {
        throw new ValidationException(`Insufficient stock for product ID: ${productId}`);
      }
      return await cartRepository.updateQuantity(existingItem.id, newQuantity);
    }

    const cartItem = CartItem.create({ userId, productId, quantity });
    await cartRepository.create(cartItem);
    return cartItem;
  },

  getCart: async (userId) => {
    logger.info(`Fetching cart for user ID: ${userId}`);
    const items = await cartRepository.findByUser(userId);
    const enrichedItems = await Promise.all(
      items.map(async (item) => {
        const product = await productRepository.findById(item.productId);
        return {
          ...item,
          product: product ? {
            id: product.id,
            name: product.name,
            price: product.price,
            imageUrl: product.image_url,
          } : null,
        };
      })
    );
    return enrichedItems;
  },

  updateCartItem: async (itemId, quantity, userId) => {
    logger.info(`Updating cart item ID: ${itemId} for user ID: ${userId}`);
    const item = await cartRepository.findById(itemId);
    if (!item) throw new NotFoundException('Cart item');
    if (item.userId !== userId) throw new ValidationException('Unauthorized access to cart item');

    const product = await productRepository.findById(item.productId);
    if (!product) throw new NotFoundException('Product');
    if (product.stock_quantity < quantity) {
      throw new ValidationException(`Insufficient stock for product ID: ${item.productId}`);
    }

    return await cartRepository.updateQuantity(itemId, quantity);
  },

  removeFromCart: async (itemId, userId) => {
    logger.info(`Removing cart item ID: ${itemId} for user ID: ${userId}`);
    const item = await cartRepository.findById(itemId);
    if (!item) throw new NotFoundException('Cart item');
    if (item.userId !== userId) throw new ValidationException('Unauthorized access to cart item');
    return await cartRepository.delete(itemId);
  },

  clearCart: async (userId) => {
    logger.info(`Clearing cart for user ID: ${userId}`);
    return await cartRepository.clear(userId);
  },
});