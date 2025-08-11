export const Category = {
  create: ({ name, description = null }) => {
    if (!name || name.trim().length < 2) {
      throw new ValidationException('Nome da categoria deve ter pelo menos 2 caracteres');
    }
    
    return Object.freeze({
      id: null,
      name: name.trim(),
      description: description?.trim() || null,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date()
    });
  },
  
  fromPersistence: (data) => Object.freeze({
    id: data.id,
    name: data.name,
    description: data.description,
    isActive: Boolean(data.is_active),
    createdAt: new Date(data.created_at),
    updatedAt: new Date(data.updated_at)
  }),
  
  update: (category, updates) => ({
    ...category,
    ...updates,
    updatedAt: new Date()
  }),
  
  deactivate: (category) => ({
    ...category,
    isActive: false,
    updatedAt: new Date()
  })
};