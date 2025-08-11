export class DomainException extends Error {
  constructor(message, code = "DOMAIN_ERROR"){
    super(message)
    this.name = "DomainException";
    this.code = code 
  }
}

export class ValidationException extends DomainException {
  constructor(message){
    super(message, "VALIDATION_ERROR");
    this.name = "ValidationException"
  }
}

export class NotFoundException extends DomainException {
  constructor(resource){
    super(`${resource} não encontrado`, "NOT_FOUND")
    this.name = "NotFoundException"
  }
}

export class BusinessException extends DomainException {
  constructor(message){
    super(message, "BUSINESS_ERROR");
    this.name = "BusinessException"
  }
}


