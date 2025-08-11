import { v4 as uuidv4 } from 'uuid';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { User } from '../../domain/entities/User.js';
import { Email } from '../../domain/valueObjects/Email.js';
import { Password } from '../../domain/valueObjects/Password.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_PATH = path.join(__dirname, '../../data/users.json');

export const UserRepositoryInMemory = {
  init: () => {
    if (!fs.existsSync(DB_PATH)) {
      fs.writeFileSync(DB_PATH, JSON.stringify([], null, 2));
    }
  },

  create: async (userOrUsers) => {
    const usersData = JSON.parse(fs.readFileSync(DB_PATH));
    const isArray = Array.isArray(userOrUsers);
    const users = isArray ? userOrUsers : [userOrUsers];
    const createdIds = [];

    for (const user of users) {
      const newUser = {
        id: uuidv4(),
        name: user.name,
        email: Email.getValue(user.email),
        password_hash: Password.getValue(user.password),
        role: user.role || 'customer',
        phone: user.phone,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      usersData.push(newUser);
      createdIds.push(newUser.id);
    }

    fs.writeFileSync(DB_PATH, JSON.stringify(usersData, null, 2));
    return isArray ? createdIds.length : createdIds[0];
  },

  findByEmail: async (email) => {
    const users = JSON.parse(fs.readFileSync(DB_PATH));
    const emailValue = typeof email === 'string' ? email : Email.getValue(email);
    const userData = users.find(u => u.email === emailValue);
    return userData ? User.fromPersistence(userData) : null;
  },

  findById: async (id) => {
    const users = JSON.parse(fs.readFileSync(DB_PATH));
    const userData = users.find(u => u.id === id);
    return userData ? User.fromPersistence(userData) : null;
  },

  findAll: async ({ page = 1, limit = 10, search = '', role = 'all' }) => {
    const users = JSON.parse(fs.readFileSync(DB_PATH));
    let filteredUsers = users;

    if (search) {
      filteredUsers = filteredUsers.filter(u =>
        u.name.toLowerCase().includes(search.toLowerCase()) ||
        u.email.toLowerCase().includes(search.toLowerCase())
      );
    }
    if (role !== 'all') {
      filteredUsers = filteredUsers.filter(u => u.role === role);
    }

    const startIndex = (page - 1) * limit;
    const paginatedUsers = filteredUsers
      .slice(startIndex, startIndex + limit)
      .map(user => User.fromPersistence(user));

    return {
      data: paginatedUsers,
      total: filteredUsers.length
    };
  },

  update: async (id, userData) => {
    const users = JSON.parse(fs.readFileSync(DB_PATH));
    const index = users.findIndex(u => u.id === id);
    if (index === -1) return null;
    users[index] = {
      ...users[index],
      name: userData.name,
      phone: userData.phone,
      updated_at: new Date().toISOString()
    };
    fs.writeFileSync(DB_PATH, JSON.stringify(users, null, 2));
    return User.fromPersistence(users[index]);
  },

  delete: async (id) => {
    const users = JSON.parse(fs.readFileSync(DB_PATH));
    const initialLength = users.length;
    const newUsers = users.filter(u => u.id !== id);
    if (newUsers.length === initialLength) return false;
    fs.writeFileSync(DB_PATH, JSON.stringify(newUsers, null, 2));
    return true;
  }
};

UserRepositoryInMemory.init();