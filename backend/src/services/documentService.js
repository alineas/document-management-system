const { DocumentNotFoundError } = require('../errors/appErrors');
const DocumentMetadataFactory = require('./documentMetadataFactory');

class DocumentService {
  constructor(documentRepository, { documentMetadataFactory } = {}) {
    this.documentRepository = documentRepository;
    this.documentMetadataFactory = documentMetadataFactory || new DocumentMetadataFactory();
  }

  createDocument({ file, owner }) {
    const document = this.documentMetadataFactory.createFromUpload({
      file,
      owner
    });

    return this.documentRepository.save(document);
  }

  listDocuments({ owner } = {}) {
    const normalizedOwner = this.documentMetadataFactory.normalizeOwner(owner);

    if (normalizedOwner) {
      return this.documentRepository.findByOwner(normalizedOwner);
    }

    return this.documentRepository.listAll();
  }

  getDocumentForDownload(documentId) {
    const document = this._getDocumentByIdOrThrow(documentId);
    return this._attachResolvedFilePath(document);
  }

  _getDocumentByIdOrThrow(documentId) {
    const document = this.documentRepository.findById(documentId);

    if (!document) {
      throw new DocumentNotFoundError(documentId);
    }

    return document;
  }

  _attachResolvedFilePath(document) {
    return {
      ...document,
      filePath: this.documentRepository.resolveStoredFilePath(document.storedName)
    };
  }
}

module.exports = {
  DocumentService
};