const { ValidationError } = require('../errors/appErrors');

function toDocumentResponse(document) {
  return {
    id: document.id,
    originalName: document.originalName,
    storedName: document.storedName,
    mimeType: document.mimeType,
    size: document.size,
    storagePath: document.storagePath,
    uploadedAt: document.uploadedAt,
    owner: document.owner
  };
}

class DocumentController {
  constructor(documentService) {
    this.documentService = documentService;

    this.upload = this.upload.bind(this);
    this.list = this.list.bind(this);
    this.download = this.download.bind(this);
  }

  upload(req, res, next) {
    try {
      if (!req.file) {
        throw new ValidationError('Campos inválidos', [
          'file é obrigatório'
        ]);
      }

      const owner = (req.body.owner || req.get('x-user-id') || '').trim();

      if (!owner) {
        throw new ValidationError('Campos inválidos', [
          'owner é obrigatório'
        ]);
      }

      const document = this.documentService.createDocument({
        file: req.file,
        owner
      });

      return res.status(201).json(toDocumentResponse(document));
    } catch (error) {
      return next(error);
    }
  }

  list(req, res, next) {
    try {
      const owner = typeof req.query.owner === 'string' ? req.query.owner.trim() : '';
      const documents = this.documentService.listDocuments({ owner: owner || undefined });
      const response = documents.map(toDocumentResponse);

      return res.status(200).json(response);
    } catch (error) {
      return next(error);
    }
  }

  download(req, res, next) {
    try {
      const document = this.documentService.getDocumentForDownload(req.params.id);
      return res.download(document.filePath, document.originalName, (error) => {
        if (error) {
          next(error);
        }
      });
    } catch (error) {
      return next(error);
    }
  }
}

module.exports = DocumentController;