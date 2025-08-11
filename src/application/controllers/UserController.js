import { asyncHandler } from '../middlewares/asyncHandler.js';
import { createLogger } from '../../shared/utils/logger.js';

const logger = createLogger('UserController');

export const UserController = (userService) => ({
  register: asyncHandler(async (req, res) => {
    const { name, email, password, role, phone } = req.body;
    logger.info(`Registering user: ${email}`);
    const { user, token } = await userService.createUser({ name, email, password, role, phone });

    res.status(201).json({
      status: 'success',
      message: 'User registered successfully.',
      data: { user, token },
    });
  }),

  login: asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    logger.info(`Logging in user: ${email}`);
    const { token, user } = await userService.login(email, password);

    res.status(200).json({
      status: 'success',
      message: 'Login successful',
      data: { user, token },
    });
  }),

  logout: asyncHandler(async (req, res) => {
    logger.info('Logging out user');
    res.status(200).json({ status: 'success', message: 'Logout successful' });
  }),

  getProfile: asyncHandler(async (req, res) => {
    logger.info(`Fetching profile for user ID: ${req.user.id}`);
    const user = await userService.getUserById(req.user.id);
    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }
    res.status(200).json({ status: 'success', data: user });
  }),

  getAllUsers: asyncHandler(async (req, res) => {
    let page = parseInt(req.query.page) || 1;
    let limit = parseInt(req.query.limit) || 10;
    const search = req.query.search || '';
    const role = req.query.role || 'all';

    if (page < 1) page = 1;
    if (limit < 1 || limit > 100) limit = 10;

    logger.info(`Fetching users: page=${page}, limit=${limit}, search=${search}, role=${role}`);

    const { data, pagination, total } = await userService.getAllUsers({ page, limit, search, role });
    res.status(200).json({
      status: 'success',
      data,
      pagination,
      total,
    });
  }),
  getOrderByUser: asyncHandler(async(req, res)=>{
    const id = req.params.id
    const order = await userService.getOrderByUser(id)
    res.status(200).json({
      status:"success",
      data: order
    })
  }),
  getUsersWithOrders: asyncHandler(async (req, res) => {
    let page = parseInt(req.query.page) || 1;
    let limit = parseInt(req.query.limit) || 10;
    const search = req.query.search || '';
    const role = req.query.role || 'all';

    if (page < 1) page = 1;
    if (limit < 1 || limit > 100) limit = 10;

    logger.info(`Fetching users with orders: page=${page}, limit=${limit}, search=${search}, role=${role}`);

    const response = await userService.getUsersWithOrders({ page, limit, search, role });
    res.status(200).json({
      status: 'success',
      data: response
    });
  }),

  getUserById: asyncHandler(async (req, res) => {
    logger.info(`Fetching user by ID: ${req.params.id}`);
    const user = await userService.getUserById(req.params.id);
    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }

    res.status(200).json({
      status: 'success',
      data: user,
    });
  }),

  updateUser: asyncHandler(async (req, res) => {
    logger.info(`Updating user: ${req.params.id}`);
    if (req.user.role !== 'admin' && req.user.id.toString() !== req.params.id) {
      res.status(403);
      throw new Error('Not authorized to update this user');
    }

    const { name, phone } = req.body;
    const user = await userService.updateUser(req.params.id, { name, phone });

    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }

    res.status(200).json({
      status: 'success',
      data: user,
    });
  }),

  deleteUser: asyncHandler(async (req, res) => {
    logger.info(`Deleting user: ${req.params.id}`);
    const deleted = await userService.deleteUser(req.params.id);
    if (!deleted) {
      res.status(404);
      throw new Error('User not found');
    }
    res.status(200).json({ status: 'success', message: 'User deleted' });
  }),
});