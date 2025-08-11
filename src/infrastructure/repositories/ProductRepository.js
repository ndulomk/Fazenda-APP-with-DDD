import { DatabaseConnection } from "../database/sqlite.js";
import { Product } from "../../domain/entities/Product.js";

export const ProductRepository = {
  create: async (product) => {
    console.log(product)
    const sql = `
      INSERT INTO products (name, description, price, stock_quantity, category_id, image_url, is_active)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `;
    
    const result = await DatabaseConnection.run(sql, [
      product.name,
      product.description,
      product.price,
      product.stockQuantity,
      product.categoryId,
      product.imageUrl,
      product.isActive ? 1 : 0
    ]);
    
    return result.lastID;
  },
  
  findById: async (id) => {
    const sql = `
      SELECT p.*, c.name as category_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.id = ?
    `;
    
    const productData = await DatabaseConnection.get(sql, [id]);
    return productData ? Product.fromPersistence(productData) : null;
  },
  
  findAll: async (filters = {}) => {
    let sql = `
      SELECT p.*, c.name as category_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE 1=1
    `;
    
    const params = [];
    
    if (filters.categoryId) {
      sql += ` AND p.category_id = ?`;
      params.push(filters.categoryId);
    }
    
    if (filters.isActive !== undefined) {
      sql += ` AND p.is_active = ?`;
      params.push(filters.isActive ? 1 : 0);
    }
    
    if (filters.minPrice) {
      sql += ` AND p.price >= ?`;
      params.push(filters.minPrice);
    }
    
    if (filters.maxPrice) {
      sql += ` AND p.price <= ?`;
      params.push(filters.maxPrice);
    }
    
    if (filters.inStock) {
      sql += ` AND p.stock_quantity > 0`;
    }
    
    sql += ` ORDER BY p.created_at DESC`;
    
    if (filters.limit) {
      sql += ` LIMIT ?`;
      params.push(filters.limit);
    }
    
    const productsData = await DatabaseConnection.query(sql, params);
    return productsData.map(Product.fromPersistence);
  },
  
  findByCategory: async (categoryId) => {
    const sql = `
      SELECT p.*, c.name as category_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.category_id = ? AND p.is_active = 1
      ORDER BY p.name ASC
    `;
    
    const productsData = await DatabaseConnection.query(sql, [categoryId]);
    return productsData.map(Product.fromPersistence);
  },
  
  search: async (searchTerm) => {
    const sql = `
      SELECT p.*, c.name as category_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE (p.name LIKE ? OR p.description LIKE ?) AND p.is_active = 1
      ORDER BY p.name ASC
    `;
    
    const searchPattern = `%${searchTerm}%`;
    const productsData = await DatabaseConnection.query(sql, [searchPattern, searchPattern]);
    return productsData.map(Product.fromPersistence);
  },
  
  update: async (id, productData) => {
    const sql = `
      UPDATE products 
      SET name = ?, description = ?, price = ?, stock_quantity = ?, 
          category_id = ?, image_url = ?, is_active = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `;
    
    await DatabaseConnection.run(sql, [
      productData.name,
      productData.description,
      productData.price,
      productData.stockQuantity,
      productData.categoryId,
      productData.imageUrl,
      productData.isActive ? 1 : 0,
      id
    ]);
    
    return ProductRepository.findById(id);
  },
  
  updateStock: async (id, newStockQuantity) => {
    const sql = `
      UPDATE products 
      SET stock_quantity = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `;
    
    const result = await DatabaseConnection.run(sql, [newStockQuantity, id]);
    return result.changes > 0;
  },
  
  delete: async (id) => {
    const orderItemCount = await DatabaseConnection.get(
      `SELECT COUNT(*) as count FROM order_items WHERE product_id = ?`,
      [id]
    );
    
    const cartItemCount = await DatabaseConnection.get(
      `SELECT COUNT(*) as count FROM cart_items WHERE product_id = ?`,
      [id]
    );
    
    if (orderItemCount.count > 0 || cartItemCount.count > 0) {
      const sql = `UPDATE products SET is_active = 0, updated_at = CURRENT_TIMESTAMP WHERE id = ?`;
      const result = await DatabaseConnection.run(sql, [id]);
      return result.changes > 0;
    }
    
    const sql = `DELETE FROM products WHERE id = ?`;
    const result = await DatabaseConnection.run(sql, [id]);
    return result.changes > 0;
  }
};