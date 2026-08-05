class DocumentRepository {
  constructor() {
    this.documents = new Map();
  }

  save(document) {
    this.documents.set(document.id, document);
    return document;
  }

  findById(id) {
    return this.documents.get(id) || null;
  }

  listAll() {
    return Array.from(this.documents.values());
  }
}

module.exports = DocumentRepository;