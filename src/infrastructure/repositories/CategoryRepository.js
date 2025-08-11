export const CategoryRepository = {
  create: async (category) => {
    const sql = `
      INSERT INTO categories (name, description, is_active)
      VALUES (?, ?, ?)
    `;
    
    const result = await DatabaseConnection.run(sql, [
      category.name,
      category.description,
      category.isActive ? 1 : 0
    ]);
    
    return result.lastID;
  },
  
  findById: async (id) => {
    const sql = `SELECT * FROM categories WHERE id = ?`;
    const categoryData = await DatabaseConnection.get(sql, [id]);
    
    return categoryData ? Category.fromPersistence(categoryData) : null;
  },
  
  findByName: async (name) => {
    const sql = `SELECT * FROM categories WHERE name = ? COLLATE NOCASE`;
    const categoryData = await DatabaseConnection.get(sql, [name]);
    
    return categoryData ? Category.fromPersistence(categoryData) : null;
  },
  
  findAll: async (includeInactive = false) => {
    const sql = includeInactive 
      ? `SELECT * FROM categories ORDER BY name ASC`
      : `SELECT * FROM categories WHERE is_active = 1 ORDER BY name ASC`;
      
    const categoriesData = await DatabaseConnection.query(sql);
    return categoriesData.map(Category.fromPersistence);
  },
  
  update: async (id, categoryData) => {
    const sql = `
      UPDATE categories 
      SET name = ?, description = ?, is_active = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `;
    
    await DatabaseConnection.run(sql, [
      categoryData.name,
      categoryData.description,
      categoryData.isActive ? 1 : 0,
      id
    ]);
    
    return SqliteCategoryRepository.findById(id);
  },
  
  delete: async (id) => {
    // Check if category has products
    const productCount = await DatabaseConnection.get(
      `SELECT COUNT(*) as count FROM products WHERE category_id = ?`,
      [id]
    );
    
    if (productCount.count > 0) {
      throw new BusinessException('Não é possível excluir categoria com produtos associados');
    }
    
    const sql = `DELETE FROM categories WHERE id = ?`;
    const result = await DatabaseConnection.run(sql, [id]);
    return result.changes > 0;
  }
};
