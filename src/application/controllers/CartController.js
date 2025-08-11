import { asyncHandler } from '../middlewares/asyncHandler.js';
import { createLogger } from '../../shared/utils/logger.js';

const logger = createLogger('CartController');

export const CartController = (cartService) => ({
  addToCart: asyncHandler(async (req, res) => {
    const { productId, quantity } = req.body;
    const userId = req.user.id;
    logger.info(`Adding to cart for user ID: ${userId}, product ID: ${productId}`);
    const cartItem = await cartService.addToCart(userId, productId, quantity);
    res.status(201).json({
      status: 'success',
      message: 'Item added to cart.',
      data: cartItem,
    });
  }),

  getCart: asyncHandler(async (req, res) => {
    const userId = req.user.id;
    logger.info(`Fetching cart for user ID: ${userId}`);
    const cartItems = await cartService.getCart(userId);
    res.status(200).json({
      status: 'success',
      data: cartItems,
    });
  }),

  updateCartItem: asyncHandler(async (req, res) => {
    const { itemId } = req.params;
    const { quantity } = req.body;
    const userId = req.user.id;
    logger.info(`Updating cart item ID: ${itemId} for user ID: ${userId}`);
    const cartItem = await cartService.updateCartItem(itemId, quantity, userId);
    res.status(200).json({
      status: 'success',
      data: cartItem,
    });
  }),

  removeFromCart: asyncHandler(async (req, res) => {
    const { itemId } = req.params;
    const userId = req.user.id;
    logger.info(`Removing cart item ID: ${itemId} for user ID: ${userId}`);
    const deleted = await cartService.removeFromCart(itemId, userId);
    if (!deleted) {
      res.status(404);
      throw new Error('Cart item not found');
    }
    res.status(200).json({ status: 'success', message: 'Item removed from cart' });
  }),

  clearCart: asyncHandler(async (req, res) => {
    const userId = req.user.id;
    logger.info(`Clearing cart for user ID: ${userId}`);
    const cleared = await cartService.clearCart(userId);
    res.status(200).json({ status: 'success', message: 'Cart cleared' });
  }),
});