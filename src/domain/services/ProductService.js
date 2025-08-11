import { ProductRepository } from '../../infrastructure/repositories/ProductRepository.js';
import { NotFoundException, ValidationException } from '../../shared/exceptions/DomainException.js';
import path from 'path';
import fs from 'fs/promises';
import { Product } from "../entities/Product.js"
export const ProductService = {
  create: async (productData, imageFile = null) => {
    // Validate required fields
    if (!productData.name || !productData.price) {
      throw new ValidationException('Nome e preço são obrigatórios');
    }

    if (productData.price <= 0) {
      throw new ValidationException('Preço deve ser maior que zero');
    }

    if (productData.stockQuantity < 0) {
      throw new ValidationException('Quantidade em estoque não pode ser negativa');
    }

    let imageUrl = null;
    
    // Handle image upload
    if (imageFile) {
      imageUrl = await ProductService.uploadImage(imageFile);
    }

    const product = {
      ...productData,
      imageUrl,
      isActive: productData.isActive !== undefined ? productData.isActive : true
    };

    const productId = await ProductRepository.create(product);
    return await ProductRepository.findById(productId);
  },

  findById: async (id) => {
    if (!id || isNaN(id)) {
      throw new ValidationException('ID do produto é obrigatório e deve ser um número');
    }

    const product = await ProductRepository.findById(id);
    if (!product) {
      throw new NotFoundException('Produto não encontrado');
    }

    return product;
  },

  findAll: async (filters = {}) => {
    // Validate filters
    if (filters.minPrice && filters.minPrice < 0) {
      throw new ValidationException('Preço mínimo não pode ser negativo');
    }

    if (filters.maxPrice && filters.maxPrice < 0) {
      throw new ValidationException('Preço máximo não pode ser negativo');
    }

    if (filters.minPrice && filters.maxPrice && filters.minPrice > filters.maxPrice) {
      throw new ValidationException('Preço mínimo não pode ser maior que o preço máximo');
    }

    return await ProductRepository.findAll(filters);
  },

  findByCategory: async (categoryId) => {
    if (!categoryId || isNaN(categoryId)) {
      throw new ValidationException('ID da categoria é obrigatório e deve ser um número');
    }

    return await ProductRepository.findByCategory(categoryId);
  },

  search: async (searchTerm) => {
    if (!searchTerm || searchTerm.trim().length < 2) {
      throw new ValidationException('Termo de busca deve ter pelo menos 2 caracteres');
    }

    return await ProductRepository.search(searchTerm.trim());
  },

  update: async (id, productData, imageFile = null) => {
    if (!id || isNaN(id)) {
      throw new ValidationException('ID do produto é obrigatório e deve ser um número');
    }

    // Check if product exists
    const existingProduct = await ProductRepository.findById(id);
    if (!existingProduct) {
      throw new NotFoundException('Produto não encontrado');
    }

    // Validate data
    if (productData.price !== undefined && productData.price <= 0) {
      throw new ValidationException('Preço deve ser maior que zero');
    }

    if (productData.stockQuantity !== undefined && productData.stockQuantity < 0) {
      throw new ValidationException('Quantidade em estoque não pode ser negativa');
    }

    let imageUrl = existingProduct.imageUrl;

    // Handle new image upload
    if (imageFile) {
      // Delete old image if exists
      if (existingProduct.imageUrl) {
        await ProductService.deleteImage(existingProduct.imageUrl);
      }
      imageUrl = await ProductService.uploadImage(imageFile);
    }

    const updatedData = {
      name: productData.name || existingProduct.name,
      description: productData.description || existingProduct.description,
      price: productData.price || existingProduct.price,
      stockQuantity: productData.stockQuantity !== undefined ? productData.stockQuantity : existingProduct.stockQuantity,
      categoryId: productData.categoryId || existingProduct.categoryId,
      imageUrl,
      isActive: productData.isActive !== undefined ? productData.isActive : existingProduct.isActive
    };

    return await ProductRepository.update(id, updatedData);
  },

  updateStock: async (id, newStockQuantity) => {
    if (!id || isNaN(id)) {
      throw new ValidationException('ID do produto é obrigatório e deve ser um número');
    }

    if (newStockQuantity < 0) {
      throw new ValidationException('Quantidade em estoque não pode ser negativa');
    }

    const product = await ProductRepository.findById(id);
    if (!product) {
      throw new NotFoundException('Produto não encontrado');
    }

    const updated = await ProductRepository.updateStock(id, newStockQuantity);
    if (!updated) {
      throw new Error('Erro ao atualizar estoque do produto');
    }

    return await ProductRepository.findById(id);
  },

  delete: async (id) => {
    if (!id || isNaN(id)) {
      throw new ValidationException('ID do produto é obrigatório e deve ser um número');
    }

    const product = await ProductRepository.findById(id);
    if (!product) {
      throw new NotFoundException('Produto não encontrado');
    }

    const deleted = await ProductRepository.delete(id);
    if (!deleted) {
      throw new Error('Erro ao deletar produto');
    }

    // Delete image file if product was actually deleted (not just deactivated)
    if (product.imageUrl) {
      try {
        await ProductService.deleteImage(product.imageUrl);
      } catch (error) {
        console.warn('Erro ao deletar imagem do produto:', error.message);
      }
    }

    return { message: 'Produto deletado com sucesso' };
  },

  uploadImage: async (file) => {
    const uploadDir = 'uploads/products';
    
    // Create upload directory if it doesn't exist
    try {
      await fs.mkdir(uploadDir, { recursive: true });
    } catch (error) {
      console.error('Error creating upload directory:', error);
    }

    // Generate unique filename
    const fileExtension = path.extname(file.originalname);
    const filename = `product_${Date.now()}_${Math.random().toString(36).substring(7)}${fileExtension}`;
    const filepath = path.join(uploadDir, filename);

    // Save file
    await fs.writeFile(filepath, file.buffer);

    return `/static/products/${filename}`;
  },

  deleteImage: async (imageUrl) => {
    if (!imageUrl || !imageUrl.startsWith('/static/products/')) {
      return;
    }

    const filename = path.basename(imageUrl);
    const filepath = path.join('uploads/products', filename);

    try {
      await fs.unlink(filepath);
    } catch (error) {
      console.warn('Error deleting image file:', error.message);
    }
  }
};