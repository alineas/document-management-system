const express = require('express');
const multer = require('multer');
const path = require('path');
const { randomUUID } = require('crypto');
const DocumentRepository = require('../repositories/documentRepository');
const { DocumentService } = require('../services/documentService');
const DocumentController = require('../controllers/documentController');

const storageDirectory = path.resolve(__dirname, '../../storage');

const storage = multer.diskStorage({
  destination: (req, file, callback) => {
    callback(null, storageDirectory);
  },
  filename: (req, file, callback) => {
    const extension = path.extname(file.originalname);
    callback(null, `${Date.now()}-${randomUUID()}${extension}`);
  }
});

const upload = multer({ storage });

const documentRepository = new DocumentRepository();
const documentService = new DocumentService(documentRepository);
const documentController = new DocumentController(documentService);

const router = express.Router();

router.post('/upload', upload.single('document'), documentController.upload);
router.get('/documents', documentController.list);
router.get('/documents/:id/download', documentController.download);

module.exports = router;