const express = require('express');

function createDocumentRoutes({ documentController, uploadDocumentMiddleware }) {
  const router = express.Router();

  router.post('/upload', uploadDocumentMiddleware, documentController.upload);
  router.get('/documents', documentController.list);
  router.get('/documents/:id/download', documentController.download);

  return router;
}

module.exports = createDocumentRoutes;