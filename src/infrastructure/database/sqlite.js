import sqlite3 from 'sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dataDir = path.resolve(__dirname, '../../data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'fazenda.db');

export const DatabaseConnection = {
  instance: null,
  getInstance: () => {
    if (!DatabaseConnection.instance) {
      DatabaseConnection.instance = new sqlite3.Database(dbPath, (err) => {
        if (err) {
          console.error('Erro ao abrir o banco:', err.message);
          throw err;
        }
      });
    }
    return DatabaseConnection.instance;
  },

  initialize: async () => {
    const db = DatabaseConnection.getInstance();
    return new Promise((resolve, reject) => {
      db.serialize(() => {
        // Create users table
        db.run(
          `
          CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            role TEXT DEFAULT 'customer',
            phone TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
          )
          `,
          (err) => {
            if (err) return reject(err);
          }
        );

        db.run(`
          CREATE TABLE IF NOT EXISTS categories (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL UNIQUE,
            description TEXT,
            is_active BOOLEAN DEFAULT true,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
          )
        `, (err) => {
          if (err) return reject(err);
        });

        // Create products table
        db.run(`
          CREATE TABLE IF NOT EXISTS products (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            description TEXT,
            price DECIMAL(10,2) NOT NULL,
            stock_quantity INTEGER NOT NULL DEFAULT 0,
            category_id INTEGER,
            image_url TEXT,
            is_active BOOLEAN DEFAULT true,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (category_id) REFERENCES categories(id)
          )
        `, (err) => {
          if (err) return reject(err);
        });
        // db.run(`
        //   DROP TABLE IF EXISTS cart_items
        // `, (err) => {
        //   if (err) return reject(err);
        // });
        // Create cart_items table
        db.run(`
          CREATE TABLE IF NOT EXISTS cart_items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER,
            product_id INTEGER,
            quantity INTEGER NOT NULL DEFAULT 1,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
            UNIQUE(user_id, product_id)
          )
        `, (err) => {
          if (err) return reject(err);
        });

        // Create orders table
        db.run(`
          CREATE TABLE IF NOT EXISTS orders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER,
            total_amount DECIMAL(10,2) NOT NULL,
            status TEXT CHECK(status IN ('pending', 'confirmed', 'completed', 'cancelled')) DEFAULT 'pending',
            customer_name TEXT NOT NULL,
            customer_phone TEXT NOT NULL,
            delivery_address TEXT,
            notes TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id)
          )
        `, (err) => {
          if (err) return reject(err);
        });

        // Create order_items table
        db.run(`
          CREATE TABLE IF NOT EXISTS order_items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            order_id INTEGER,
            product_id INTEGER,
            quantity INTEGER NOT NULL,
            unit_price DECIMAL(10,2) NOT NULL,
            subtotal DECIMAL(10,2) NOT NULL,
            FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
            FOREIGN KEY (product_id) REFERENCES products(id)
          )
        `, (err) => {
          if (err) return reject(err);
        });

        // Create indexes
        // Create indexes for better performance
        db.run(`CREATE INDEX IF NOT EXISTS idx_users_email ON users (email)`, (err) => {
          if (err) return reject(err);
        });
        
        db.run(`CREATE INDEX IF NOT EXISTS idx_users_role ON users (role)`, (err) => {
          if (err) return reject(err);
        });
        
        db.run(`CREATE INDEX IF NOT EXISTS idx_products_category ON products (category_id)`, (err) => {
          if (err) return reject(err);
        });
        
        db.run(`CREATE INDEX IF NOT EXISTS idx_products_active ON products (is_active)`, (err) => {
          if (err) return reject(err);
        });
        
        db.run(`CREATE INDEX IF NOT EXISTS idx_cart_user ON cart_items (user_id)`, (err) => {
          if (err) return reject(err);
        });
        
        db.run(`CREATE INDEX IF NOT EXISTS idx_orders_user ON orders (user_id)`, (err) => {
          if (err) return reject(err);
        });
        
        db.run(`CREATE INDEX IF NOT EXISTS idx_orders_status ON orders (status)`, (err) => {
          if (err) return reject(err);
        });
        resolve();
      });
    });
  },

  query: (sql, params = []) => {
    const db = DatabaseConnection.getInstance();
    return new Promise((resolve, reject) => {
      db.all(sql, params, (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  },

  get: (sql, params = []) => {
    const db = DatabaseConnection.getInstance();
    return new Promise((resolve, reject) => {
      db.get(sql, params, (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  },

  run: (sql, params = []) => {
    const db = DatabaseConnection.getInstance();
    return new Promise((resolve, reject) => {
      db.run(sql, params, function (err) {
        if (err) reject(err);
        else resolve({ lastID: this.lastID, changes: this.changes });
      });
    });
  },

  close: () => {
    const db = DatabaseConnection.instance;
    if (db) {
      return new Promise((resolve, reject) => {
        db.close((err) => {
          if (err) {
            console.error('Error closing database:', err.message);
            reject(err);
          } else {
            DatabaseConnection.instance = null;
            resolve();
          }
        });
      });
    }
    return Promise.resolve();
  }
};