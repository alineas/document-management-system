const { randomUUID } = require('crypto');

class DocumentNotFoundError extends Error {
  constructor(id) {
    super(`Documento com id ${id} não encontrado`);
    this.name = 'DocumentNotFoundError';
  }
}

class DocumentService {
  constructor(documentRepository) {
    this.documentRepository = documentRepository;
  }

  createDocument({ file, owner }) {
    const document = {
      id: randomUUID(),
      originalName: file.originalname,
      storedName: file.filename,
      path: file.path,
      size: file.size,
      uploadedAt: new Date().toISOString(),
      owner: owner || 'anonymous'
    };

    return this.documentRepository.save(document);
  }

  listDocuments() {
    return this.documentRepository.listAll();
  }

  getDocumentForDownload(documentId) {
    const document = this.documentRepository.findById(documentId);

    if (!document) {
      throw new DocumentNotFoundError(documentId);
    }

    return document;
  }
}

module.exports = {
  DocumentService,
  DocumentNotFoundError
};