const { randomUUID } = require('crypto');

class DocumentMetadataFactory {
  createFromUpload({ file, owner }) {
    const storedName = file.filename;

    return {
      id: randomUUID(),
      originalName: file.originalname,
      storedName,
      mimeType: file.mimetype,
      storagePath: this.createStoragePath(storedName),
      size: file.size,
      uploadedAt: new Date().toISOString(),
      owner: this.normalizeOwner(owner)
    };
  }

  normalizeOwner(owner) {
    if (typeof owner !== 'string') {
      return '';
    }

    return owner.trim();
  }

  createStoragePath(storedName) {
    return `storage/${storedName}`;
  }
}

module.exports = DocumentMetadataFactory;