const IProductRepository = {
  create: async (product) => { throw new Error('Not implemented'); },
  findById: async (id) => { throw new Error('Not implemented'); },
  findAll: async (filters = {}) => { throw new Error('Not implemented'); },
  findByCategory: async (categoryId) => { throw new Error('Not implemented'); },
  search: async (searchTerm) => { throw new Error('Not implemented'); },
  update: async (id, product) => { throw new Error('Not implemented'); },
  updateStock: async (id, quantity) => { throw new Error('Not implemented'); },
  delete: async (id) => { throw new Error('Not implemented'); }
};
