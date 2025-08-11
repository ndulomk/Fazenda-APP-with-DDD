export const Product = {
  create: ({ name, description, price, stockQuantity, categoryId, imageUrl = null }) => {
    if (!name || name.trim().length < 2) {
      throw new ValidationException('Nome do produto deve ter pelo menos 2 caracteres');
    }
    
    if (!price || price <= 0) {
      throw new ValidationException('Preço deve ser maior que zero');
    }
    
    if (stockQuantity < 0) {
      throw new ValidationException('Quantidade em estoque não pode ser negativa');
    }
    
    if (!categoryId) {
      throw new ValidationException('Categoria é obrigatória');
    }
    
    return Object.freeze({
      id: null,
      name: name.trim(),
      description: description?.trim() || null,
      price: parseFloat(price),
      stockQuantity: parseInt(stockQuantity),
      categoryId: parseInt(categoryId),
      imageUrl,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date()
    });
  },
  
  fromPersistence: (data) => Object.freeze({
    id: data.id,
    name: data.name,
    description: data.description,
    price: parseFloat(data.price),
    stockQuantity: data.stock_quantity,
    categoryId: data.category_id,
    imageUrl: data.image_url,
    isActive: Boolean(data.is_active),
    createdAt: new Date(data.created_at),
    updatedAt: new Date(data.updated_at),
    // Include category info if joined
    category: data.category_name ? {
      id: data.category_id,
      name: data.category_name
    } : null
  }),
  
  validateStock: (product, quantity) => {
    return product.stockQuantity >= quantity;
  },
  
  updateStock: (product, quantity) => {
    if (!Product.validateStock(product, quantity)) {
      throw new BusinessException('Estoque insuficiente');
    }
    
    return {
      ...product,
      stockQuantity: product.stockQuantity - quantity,
      updatedAt: new Date()
    };
  },
  
  addStock: (product, quantity) => ({
    ...product,
    stockQuantity: product.stockQuantity + quantity,
    updatedAt: new Date()
  }),
  
  update: (product, updates) => ({
    ...product,
    ...updates,
    price: updates.price ? parseFloat(updates.price) : product.price,
    stockQuantity: updates.stockQuantity !== undefined ? parseInt(updates.stockQuantity) : product.stockQuantity,
    categoryId: updates.categoryId ? parseInt(updates.categoryId) : product.categoryId,
    updatedAt: new Date()
  }),
  
  deactivate: (product) => ({
    ...product,
    isActive: false,
    updatedAt: new Date()
  }),
  
  activate: (product) => ({
    ...product,
    isActive: true,
    updatedAt: new Date()
  })
};