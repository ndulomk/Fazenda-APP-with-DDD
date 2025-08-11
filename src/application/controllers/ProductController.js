import { ProductService } from '../../domain/services/ProductService.js';
import { ValidationException, NotFoundException } from '../../shared/exceptions/DomainException.js';

export const ProductController = {
  create: async (req, res) => {
    try {
      const productData = req.body;
      const imageFile = req.file;

      const product = await ProductService.create(productData, imageFile);
      
      res.status(201).json({
        success: true,
        message: 'Produto criado com sucesso',
        data: product
      });
    } catch (error) {
      if (error instanceof ValidationException) {
        return res.status(400).json({
          success: false,
          message: error.message
        });
      }

      console.error('Error creating product:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      });
    }
  },

  findById: async (req, res) => {
    try {
      const { id } = req.params;
      const product = await ProductService.findById(parseInt(id));

      res.json({
        success: true,
        data: product
      });
    } catch (error) {
      if (error instanceof ValidationException) {
        return res.status(400).json({
          success: false,
          message: error.message
        });
      }

      if (error instanceof NotFoundException) {
        return res.status(404).json({
          success: false,
          message: error.message
        });
      }

      console.error('Error finding product:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      });
    }
  },

  findAll: async (req, res) => {
    try {
      const filters = {
        categoryId: req.query.categoryId ? parseInt(req.query.categoryId) : undefined,
        isActive: req.query.isActive !== undefined ? req.query.isActive === 'true' : undefined,
        minPrice: req.query.minPrice ? parseFloat(req.query.minPrice) : undefined,
        maxPrice: req.query.maxPrice ? parseFloat(req.query.maxPrice) : undefined,
        inStock: req.query.inStock === 'true',
        limit: req.query.limit ? parseInt(req.query.limit) : undefined
      };

      const products = await ProductService.findAll(filters);

      res.json({
        success: true,
        data: products,
        count: products.length
      });
    } catch (error) {
      if (error instanceof ValidationException) {
        return res.status(400).json({
          success: false,
          message: error.message
        });
      }

      console.error('Error finding products:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      });
    }
  },

  findByCategory: async (req, res) => {
    try {
      const { categoryId } = req.params;
      const products = await ProductService.findByCategory(parseInt(categoryId));

      res.json({
        success: true,
        data: products,
        count: products.length
      });
    } catch (error) {
      if (error instanceof ValidationException) {
        return res.status(400).json({
          success: false,
          message: error.message
        });
      }

      console.error('Error finding products by category:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      });
    }
  },

  search: async (req, res) => {
    try {
      const { q } = req.query;
      const products = await ProductService.search(q);

      res.json({
        success: true,
        data: products,
        count: products.length
      });
    } catch (error) {
      if (error instanceof ValidationException) {
        return res.status(400).json({
          success: false,
          message: error.message
        });
      }

      console.error('Error searching products:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      });
    }
  },

  update: async (req, res) => {
    try {
      const { id } = req.params;
      const productData = req.body;
      const imageFile = req.file;

      const product = await ProductService.update(parseInt(id), productData, imageFile);

      res.json({
        success: true,
        message: 'Produto atualizado com sucesso',
        data: product
      });
    } catch (error) {
      if (error instanceof ValidationException) {
        return res.status(400).json({
          success: false,
          message: error.message
        });
      }

      if (error instanceof NotFoundException) {
        return res.status(404).json({
          success: false,
          message: error.message
        });
      }

      console.error('Error updating product:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      });
    }
  },

  updateStock: async (req, res) => {
    try {
      const { id } = req.params;
      const { stockQuantity } = req.body;

      const product = await ProductService.updateStock(parseInt(id), stockQuantity);

      res.json({
        success: true,
        message: 'Estoque atualizado com sucesso',
        data: product
      });
    } catch (error) {
      if (error instanceof ValidationException) {
        return res.status(400).json({
          success: false,
          message: error.message
        });
      }

      if (error instanceof NotFoundException) {
        return res.status(404).json({
          success: false,
          message: error.message
        });
      }

      console.error('Error updating product stock:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      });
    }
  },

  delete: async (req, res) => {
    try {
      const { id } = req.params;
      const result = await ProductService.delete(parseInt(id));

      res.json({
        success: true,
        message: result.message
      });
    } catch (error) {
      if (error instanceof ValidationException) {
        return res.status(400).json({
          success: false,
          message: error.message
        });
      }

      if (error instanceof NotFoundException) {
        return res.status(404).json({
          success: false,
          message: error.message
        });
      }

      console.error('Error deleting product:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      });
    }
  }
};
