export const Email = {
  create: (value)=>{
    if(!value || typeof value !== 'string'){
      throw new ValidationException("Email é obrigatório")
    } 
    
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if(!emailRegex.test(value)){
      throw new ValidationException("Email inválido")
    }

    return Object.freeze({ value: value.toLocaleLowerCase() })
  },
  getValue: (email) => email.value,
  equals: (email1, email2) => email1.value === email2.value 
}