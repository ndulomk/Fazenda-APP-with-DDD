import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import { Email } from '../valueObjects/Email.js';
import { Password } from '../valueObjects/Password.js';
import { User } from '../entities/User.js';
import { ValidationException } from '../../shared/exceptions/DomainException.js';
import { createLogger } from '../../shared/utils/logger.js';

const logger = createLogger('UserService');
const JWT_SECRET = process.env.JWT_SECRET
export const UserService = (userRepository, orderRepository) => ({
  createUser: async (userData) => {
    const isArray = Array.isArray(userData);
    const users = isArray ? userData : [userData];

    logger.info(`Creating user(s): ${users.map((u) => u.email).join(', ')}`);

    const createdUsers = await Promise.all(
      users.map(async (data) => {
        const email = Email.create(data.email);
        const password = await Password.create(data.password);
        const user = User.create({
          name: data.name,
          email,
          password,
          role: "admin",
          phone: data.phone,
        });
        return user;
      })
    );

    await userRepository.create(createdUsers);

    if (!isArray) {
      const user = createdUsers[0];
      const token = jwt.sign(
        { id: user.id, role: user.role },JWT_SECRET, 
        { expiresIn: '1d' }
      );
      
      return {
        token,
        user: {
          id: user.id,
          name: user.name,
          email: Email.getValue(user.email),
          role: user.role,
          phone: user.phone,
        }
      };
    }

    return createdUsers;
  },

 login: async (email, password) => {
    logger.info(`Logging in user: ${email}`);
    
    if (!email || !password) {
      throw new ValidationException('Email and password are required');
    }

    const user = await userRepository.findByEmail(email);
    if (!user) {
      throw new ValidationException('Invalid credentials');
    }

    const isValidPassword = await bcrypt.compare(password, user.password.password);
    if (!isValidPassword) {
      throw new ValidationException('Invalid credentials');
    }

    const token = jwt.sign(
      { id: user.id, role: user.role }, JWT_SECRET, 
      { expiresIn: '1d' }
    );

    return {
      token,
      user: {
        id: user.id,
        name: user.name,
        email: Email.getValue(user.email),
        role: user.role,
        phone: user.phone,
      }
    };
  },


  getAllUsers: async ({ page, limit, search, role }) => {
    logger.info(`Fetching users: page=${page}, limit=${limit}, search=${search}, role=${role}`);
    const { data, total } = await userRepository.findAll({ page, limit, search, role });
    const totalPages = Math.ceil(total / limit);
    
    // Serialize user data properly
    const serializedData = data.map(user => ({
      id: user.id,
      name: user.name,
      email: user.email.getValue ? user.email.getValue() : (user.email.value || user.email),
      role: user.role,
      phone: user.phone,
      createdAt: user.createdAt,
    }));
    
    return {
      data: serializedData,
      total,
      pagination: { page, totalPages, limit },
    };
  },

  getUserById: async (id) => {
    logger.info(`Fetching user by ID: ${id}`);
    const user = await userRepository.findById(id);
    
    if (!user) return null;
    
    // Serialize user data properly
    return {
      id: user.id,
      name: user.name,
      email: user.email.getValue ? user.email.getValue() : (user.email.value || user.email),
      role: user.role,
      phone: user.phone,
      createdAt: user.createdAt,
    };
  },
  getOrderByUser: async(id)=>{
    const order = await orderRepository.findByUser(id, { page:1, limit:100 })
    return order
  },

  getUsersWithOrders: async ({ page = 1, limit = 10, search = '', role = 'all' }) => {
    logger.info(`Fetching users with orders: page=${page}, limit=${limit}, search=${search}, role=${role}`);
    const { data: users, total } = await userRepository.findAll({ page, limit, search, role });
    
    const usersWithOrders = await Promise.all(
      users.map(async (user) => {
        const { data: orders } = await orderRepository.findByUser(user.id, { page: 1, limit: 100 });
        return {
          id: user.id,
          name: user.name,
          email: user.email.getValue ? user.email.getValue() : (user.email.value || user.email),
          role: user.role,
          phone: user.phone,
          createdAt: user.createdAt,
          orders: orders.map(order => ({
            id: order.id,
            totalAmount: order.totalAmount,
            status: order.status,
            createdAt: order.createdAt,
            orderItems: order.orderItems,
          })),
        };
      })
    );
    
    const totalPages = Math.ceil(total / limit);
    return { data: usersWithOrders, total, pagination: { page, totalPages, limit } };
  },

  updateUser: async (id, userData) => {
    logger.info(`Updating user: ${id}`);
    const updatedUser = await userRepository.update(id, userData);
    
    if (!updatedUser) return null;
    
    // Serialize user data properly
    return {
      id: updatedUser.id,
      name: updatedUser.name,
      email: updatedUser.email.getValue ? updatedUser.email.getValue() : (updatedUser.email.value || updatedUser.email),
      role: updatedUser.role,
      phone: updatedUser.phone,
      createdAt: updatedUser.createdAt,
    };
  },

  deleteUser: async (id) => {
    logger.info(`Deleting user: ${id}`);
    return await userRepository.delete(id);
  },
});