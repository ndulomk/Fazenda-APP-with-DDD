import debug from "debug"
import { BusinessException, NotFoundException, ValidationException } from "../../shared/exceptions/DomainException.js"

const log = debug("app:errorHandler")

export const errorHandler = (err, req, res, next)=>{
  log("Error:", err)

  if(err instanceof ValidationException){
    return res.status(400).json({
      status:"fail",
      error: {
        type: "VALIDATION_ERROR",
        message: err.message
      }
    })
  }

  if(err instanceof NotFoundException){
    return res.status(404).json({
      status:"fail",
      error: {
        type: "NOT_FOUND",
        message: err.message
      }
    })
  }

  if(err instanceof BusinessException){
    return res.status(422).json({
      status:"fail",
      error: {
        type: "BUSINESS_ERROR",
        message: err.message
      }
    })
  }

  res.status(500).json({
    status:"error",
    error: {
      type: "INTERNAL_ERROR",
      message: 'Erro interno do servidor'
    }
  })
}

