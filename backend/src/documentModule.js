const { randomUUID } = require('crypto');
const multer = require('multer');
const path = require('path');
const createDocumentRoutes = require('./routes/documentRoutes');
const DocumentController = require('./controllers/documentController');
const DocumentRepository = require('./repositories/documentRepository');
const { DocumentService } = require('./services/documentService');
const { ValidationError } = require('./errors/appErrors');

const DEFAULT_ALLOWED_MIME_TYPES = [
  'application/pdf',
  'text/plain',
  'image/png',
  'image/jpeg',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
];

const DEFAULT_ALLOWED_EXTENSIONS = ['.pdf', '.txt', '.png', '.jpg', '.jpeg', '.doc', '.docx'];

function parseCsvEnv(value, defaultValues) {
  if (!value || !value.trim()) {
    return defaultValues;
  }

  const parsedValues = value
    .split(',')
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);

  return parsedValues.length > 0 ? parsedValues : defaultValues;
}

function createUploadMiddleware(storageDirectory) {
  const maxUploadSizeMb = Number(process.env.MAX_UPLOAD_SIZE_MB || '10');
  const safeMaxUploadSizeMb = Number.isFinite(maxUploadSizeMb) && maxUploadSizeMb > 0
    ? maxUploadSizeMb
    : 10;

  const allowedMimeTypes = parseCsvEnv(
    process.env.ALLOWED_UPLOAD_MIME_TYPES,
    DEFAULT_ALLOWED_MIME_TYPES
  );

  const allowedExtensions = parseCsvEnv(
    process.env.ALLOWED_UPLOAD_EXTENSIONS,
    DEFAULT_ALLOWED_EXTENSIONS
  );

  const storage = multer.diskStorage({
    destination: (req, file, callback) => {
      callback(null, storageDirectory);
    },
    filename: (req, file, callback) => {
      const extension = path.extname(file.originalname || '').toLowerCase();
      callback(null, `${Date.now()}-${randomUUID()}${extension}`);
    }
  });

  const upload = multer({
    storage,
    limits: {
      fileSize: safeMaxUploadSizeMb * 1024 * 1024,
      files: 1
    },
    fileFilter: (req, file, callback) => {
      const extension = path.extname(file.originalname || '').toLowerCase();
      const isMimeAllowed = allowedMimeTypes.includes((file.mimetype || '').toLowerCase());
      const isExtensionAllowed = allowedExtensions.includes(extension);

      if (!isMimeAllowed || !isExtensionAllowed) {
        return callback(
          new ValidationError('Campos inválidos', [
            'Tipo de arquivo não permitido para upload.'
          ])
        );
      }

      return callback(null, true);
    }
  });

  const uploadFields = upload.fields([
    { name: 'file', maxCount: 1 },
    { name: 'document', maxCount: 1 }
  ]);

  return (req, res, next) => {
    uploadFields(req, res, (error) => {
      if (error) {
        return next(error);
      }

      const uploadedFiles = [
        ...(req.files?.file || []),
        ...(req.files?.document || [])
      ];

      if (uploadedFiles.length > 1) {
        return next(
          new ValidationError('Campos inválidos', [
            'Envie apenas um arquivo por requisição.'
          ])
        );
      }

      [req.file] = uploadedFiles;
      return next();
    });
  };
}

function createDocumentModule() {
  const storageDirectory = path.resolve(__dirname, '../storage');
  const uploadDocumentMiddleware = createUploadMiddleware(storageDirectory);
  const documentRepository = new DocumentRepository({ storageDirectory });
  const documentService = new DocumentService(documentRepository);
  const documentController = new DocumentController(documentService);
  const router = createDocumentRoutes({
    documentController,
    uploadDocumentMiddleware
  });

  return { router };
}

module.exports = {
  createDocumentModule
};