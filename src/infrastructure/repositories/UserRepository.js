import { User } from '../../domain/entities/User.js';
import { Email } from '../../domain/valueObjects/Email.js';
import { Password } from '../../domain/valueObjects/Password.js';
import { DatabaseConnection } from '../database/sqlite.js';
import { createLogger } from '../../shared/utils/logger.js';

const logger = createLogger('UserRepository');

export const UserRepository = {
  create: async (userOrUsers) => {
    const isArray = Array.isArray(userOrUsers);
    const users = isArray ? userOrUsers : [userOrUsers]; 
    logger.info(`Creating ${isArray ? users.length : 1} user(s)`);

    const sql = `
      INSERT INTO users (name, email, password_hash, role, phone)
      VALUES ${users.map(() => '(?, ?, ?, ?, ?)').join(', ')}
    `;
    const params = users.flatMap((user) => [
      user.name,
      Email.getValue(user.email),
      Password.getValue(user.password),
      user.role,
      user.phone,
    ]);

    const result = await DatabaseConnection.run(sql, params);
    logger.info(`Created ${isArray ? result.changes : 1} user(s)`);
    return isArray ? result.changes : result.lastID;
  },

  findByEmailRaw: async (email) => {
    logger.info(`Finding user by email (raw): ${email}`);
    const result = await DatabaseConnection.query('SELECT * FROM users WHERE email = ?', [email]);
    
    if (result.length === 0) {
      return null;
    }

    return result[0];
  },

  findById: async (id) => {
    logger.info(`Finding user by ID: ${id}`);
    const result = await DatabaseConnection.query('SELECT * FROM users WHERE id = ?', [id]);
    console.log(result) 
    if (result.length === 0) {
      return null;
    }

    const userData = result[0];
    
    try {
      const passwordObj = await Password.fromHash(userData.password_hash);
      const emailObj = Email.create(userData.email);
      
      return {
        id: userData.id,
        name: userData.name,
        email: emailObj,
        password: passwordObj,
        role: userData.role,
        phone: userData.phone,
        createdAt: userData.created_at, 
      };
    } catch (error) {
      logger.error('Error creating domain objects:', error);
      return null;
    }
  },

  findByEmail: async (email) => {
    logger.info(`Finding user by email: ${email}`);
    const result = await DatabaseConnection.query('SELECT * FROM users WHERE email = ?', [email]);
    
    if (result.length === 0) {
      return null;
    }

    const userData = result[0];
    
    // Debug logging
    console.log('REPO DEBUG - Raw user data from DB:', {
      id: userData.id,
      name: userData.name,
      email: userData.email,
      passwordExists: !!userData.password_hash,
      passwordLength: userData.password_hash ? userData.password_hash.length : 0,
      passwordPreview: userData.password_hash ? userData.password_hash.substring(0, 10) + '...' : 'N/A'
    });

    try {
      const passwordObj = await Password.fromHash(userData.password_hash);
      const emailObj = Email.create(userData.email);

      console.log('REPO DEBUG - Created Password object:', {
        passwordObjExists: !!passwordObj,
        passwordObjType: typeof passwordObj,
        hasPasswordField: !!passwordObj.password,
        passwordFieldValue: passwordObj.password ? 'EXISTS' : 'UNDEFINED'
      });

      return {
        id: userData.id,
        name: userData.name,
        email: emailObj,
        password: passwordObj,
        role: userData.role,
        phone: userData.phone,
        createdAt: userData.created_at, 
      };
    } catch (error) {
      logger.error('Error creating domain objects:', error);
      return null;
    }
  },

  findAll: async ({ page, limit, search = '', role = 'all' }) => {
    logger.info(`Fetching users: page=${page}, limit=${limit}, search=${search}, role=${role}`);
    const offset = (page - 1) * limit;
    let sql = `SELECT * FROM users`;
    const params = [];
    
    if (search || role !== 'all') {
      sql += ` WHERE`;
      if (search) {
        sql += ` (name LIKE ? OR email LIKE ?)`;
        params.push(`%${search}%`, `%${search}%`);
      }
      if (role !== 'all') {
        sql += search ? ` AND` : '';
        sql += ` role = ?`;
        params.push(role);
      }
    }
    
    sql += ` ORDER BY created_at DESC LIMIT ? OFFSET ?`;
    params.push(limit, offset);

    const countQuery = `SELECT COUNT(*) AS total FROM users` + (search || role !== 'all' ? sql.split(' ORDER ')[0].replace('SELECT * FROM users', '') : '');
    
    try {
      const [usersData, totalResult] = await Promise.all([
        DatabaseConnection.query(sql, params),
        DatabaseConnection.query(countQuery, params.slice(0, -2)),
      ]);

      logger.info(`Found ${usersData.length} users, total: ${totalResult[0].total}`);
      
      // Convert raw data to domain objects
      const users = await Promise.all(
        usersData.map(async (userData) => {
          try {
            const emailObj = Email.create(userData.email);
            const passwordObj = await Password.fromHash(userData.password_hash);
            
            return {
              id: userData.id,
              name: userData.name,
              email: emailObj,
              password: passwordObj,
              role: userData.role,
              phone: userData.phone,
              createdAt: userData.created_at,
            };
          } catch (error) {
            logger.error(`Error converting user ${userData.id}:`, error);
            return null;
          }
        })
      );
      
      // Filter out any null values from failed conversions
      const validUsers = users.filter(user => user !== null);
      
      return {
        data: validUsers,
        total: totalResult[0].total,
      };
    } catch (error) {
      logger.error('Error fetching users:', error);
      return { data: [], total: 0 };
    }
  },

  update: async (id, userData) => {
    logger.info(`Updating user: ${id}`);
    const sql = `
      UPDATE users 
      SET name = ?, phone = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `;
    await DatabaseConnection.run(sql, [userData.name, userData.phone, id]);
    return await UserRepository.findById(id);
  },

    updateRole: async (id, userData) => {
    logger.info(`Updating user: ${id}`);
    const sql = `
      UPDATE users 
      SET name = ?, phone = ?, role = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `;
    await DatabaseConnection.run(sql, [userData.name, userData.phone,userData.role ,id]);
    return await UserRepository.findById(id);
  },

  delete: async (id) => {
    logger.info(`Deleting user: ${id}`);
    const sql = `DELETE FROM users WHERE id = ?`;
    const result = await DatabaseConnection.run(sql, [id]);
    logger.info(`Deleted ${result.changes} user(s)`);
    return result.changes > 0;
  },
};


// await UserRepository.updateRole(2583007, {
//   name:"Edgar",
//   role:"admin"
// })

// await UserRepository.findById(2583007)
