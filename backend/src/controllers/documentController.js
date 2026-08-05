const { DocumentNotFoundError } = require('../services/documentService');

class DocumentController {
  constructor(documentService) {
    this.documentService = documentService;

    this.upload = this.upload.bind(this);
    this.list = this.list.bind(this);
    this.download = this.download.bind(this);
  }

  upload(req, res) {
    if (!req.file) {
      return res.status(400).json({
        message: 'Nenhum arquivo enviado. Use o campo "document" no formulário.'
      });
    }

    const owner = req.body.owner || req.get('x-user-id');
    const document = this.documentService.createDocument({
      file: req.file,
      owner
    });

    return res.status(201).json({
      id: document.id,
      originalName: document.originalName,
      size: document.size,
      uploadedAt: document.uploadedAt,
      owner: document.owner
    });
  }

  list(req, res) {
    const documents = this.documentService.listDocuments();

    const response = documents.map((document) => ({
      id: document.id,
      originalName: document.originalName,
      size: document.size,
      uploadedAt: document.uploadedAt,
      owner: document.owner
    }));

    return res.status(200).json(response);
  }

  download(req, res) {
    try {
      const document = this.documentService.getDocumentForDownload(req.params.id);
      return res.download(document.path, document.originalName);
    } catch (error) {
      if (error instanceof DocumentNotFoundError) {
        return res.status(404).json({ message: error.message });
      }

      return res.status(500).json({ message: 'Erro interno ao baixar documento.' });
    }
  }
}

module.exports = DocumentController;