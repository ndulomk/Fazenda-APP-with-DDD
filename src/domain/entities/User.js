import { ValidationException } from "../../shared/exceptions/DomainException.js"
import { Email } from "../valueObjects/Email.js"
import { Password } from "../valueObjects/Password.js"

const UserRoles = Object.freeze({
  ADMIN: 'admin',
  CUSTOMER: 'customer'
})

export const User = {
  create: ({name, email, password, role = UserRoles.CUSTOMER, phone = null})=>{
    if(!name || name.trim().length < 2){
      throw new ValidationException('Nome deve ter pelo menos 2 caracteres')
    }
    
    if(!Object.values(UserRoles).includes(role)){
      throw new ValidationException("Role Invalido")
    }
    return Object.freeze({
      id: null,
      name: name.trim(),
      email,
      password,
      role,
      phone,
      createdAt: new Date(),
      updatedAt: new Date()
    })
  },
  fromPersistence: (data)=> Object.freeze({
    id: data.id,
    name: data.name,
    email: Email.fromHash ? Email.create(data.email) : Email.create(data.email),
    password: Password.fromHash(data.password_hash),
    role: data.role,
    phone: data.phone,
    createdAt: new Date(data.created_at),
    updatedAt: new Date(data.updated_at)
  }),
  isAdmin: (user) => user.role === UserRoles.ADMIN,
  isCustomer: (user) => user.role === UserRoles.CUSTOMER,

  updateProfile: (user, updates) => ({
    ...user,
    ...updates,
    updatedAt: new Date()
  })
}