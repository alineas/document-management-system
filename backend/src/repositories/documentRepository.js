const path = require('path');
const { InvalidDocumentPathError } = require('../errors/appErrors');

class DocumentRepository {
  constructor({ storageDirectory }) {
    this.documents = new Map();
    this.storageDirectory = storageDirectory;
  }

  save(document) {
    this.documents.set(document.id, document);
    return document;
  }

  findById(id) {
    return this.documents.get(id) || null;
  }

  findByOwner(owner) {
    return Array.from(this.documents.values()).filter((document) => document.owner === owner);
  }

  listAll() {
    return Array.from(this.documents.values());
  }

  resolveStoredFilePath(storedName) {
    if (!storedName || typeof storedName !== 'string') {
      throw new InvalidDocumentPathError();
    }

    const normalizedFileName = path.basename(storedName);

    if (normalizedFileName !== storedName) {
      throw new InvalidDocumentPathError();
    }

    const absolutePath = path.resolve(this.storageDirectory, normalizedFileName);
    const storagePrefix = `${this.storageDirectory}${path.sep}`;

    if (!absolutePath.startsWith(storagePrefix)) {
      throw new InvalidDocumentPathError();
    }

    return absolutePath;
  }
}

module.exports = DocumentRepository;