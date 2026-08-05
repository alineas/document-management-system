// Seed do servidor backend do Document Management System.
//
// Este arquivo é apenas um ponto de partida mínimo. Ao longo do workshop você
// vai usar o Agent Mode do GitHub Copilot para construir as camadas:
//   - routes/       (definição das rotas)
//   - controllers/  (entrada HTTP e validação)
//   - services/     (regras de negócio)
//   - repositories/ (persistência: arquivos locais + metadados em memória)
//
// Restrição do projeto: uploads são gravados no filesystem local da aplicação
// usando multer com diskStorage. Não utilize provedores externos.

const express = require('express');
const { MulterError } = require('multer');
const { createDocumentModule } = require('./documentModule');
const { AppError } = require('./errors/appErrors');

const app = express();
const PORT = process.env.PORT || 3000;
const { router: documentRoutes } = createDocumentModule();

function createErrorPayload(code, message, details) {
  return {
    error: {
      code,
      message,
      ...(details && details.length > 0 ? { details } : {})
    }
  };
}

app.use(express.json());
app.use(documentRoutes);

// Endpoint de verificação de saúde. As demais rotas (/upload, /documents,
// /documents/:id/download) serão implementadas durante o Passo 2.
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use((error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  if (error instanceof AppError) {
    return res
      .status(error.status)
      .json(createErrorPayload(error.code, error.message, error.details));
  }

  if (error instanceof MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res
        .status(413)
        .json(createErrorPayload('FILE_TOO_LARGE', 'Arquivo excede o limite permitido'));
    }

    return res
      .status(400)
      .json(createErrorPayload('UPLOAD_ERROR', 'Falha ao processar upload'));
  }

  return res
    .status(500)
    .json(createErrorPayload('INTERNAL_ERROR', 'Erro interno do servidor'));
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`DMS backend ouvindo na porta ${PORT}`);
  });
}

module.exports = app;
