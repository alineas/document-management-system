class AppError extends Error {
  constructor({ status, code, message, details }) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

class ValidationError extends AppError {
  constructor(message, details = []) {
    super({
      status: 400,
      code: 'VALIDATION_ERROR',
      message,
      details
    });
    this.name = 'ValidationError';
  }
}

class DocumentNotFoundError extends AppError {
  constructor(id) {
    super({
      status: 404,
      code: 'DOCUMENT_NOT_FOUND',
      message: `Documento com id ${id} não encontrado`
    });
    this.name = 'DocumentNotFoundError';
  }
}

class InvalidDocumentPathError extends AppError {
  constructor() {
    super({
      status: 500,
      code: 'INVALID_DOCUMENT_PATH',
      message: 'Falha ao resolver caminho do documento.'
    });
    this.name = 'InvalidDocumentPathError';
  }
}

module.exports = {
  AppError,
  ValidationError,
  DocumentNotFoundError,
  InvalidDocumentPathError
};