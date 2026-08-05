const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs/promises');
const path = require('node:path');
const app = require('../src/app');

const storageDir = path.resolve(__dirname, '../storage');

async function startTestServer() {
  return new Promise((resolve) => {
    const server = app.listen(0, () => {
      const address = server.address();
      const baseUrl = `http://127.0.0.1:${address.port}`;
      resolve({ server, baseUrl });
    });
  });
}

async function getStorageFileSet() {
  const fileNames = await fs.readdir(storageDir);
  return new Set(fileNames);
}

async function removeNewStorageFiles(beforeSet) {
  const afterFiles = await fs.readdir(storageDir);

  const filesToRemove = afterFiles.filter((fileName) => !beforeSet.has(fileName));

  await Promise.all(
    filesToRemove.map((fileName) => fs.unlink(path.join(storageDir, fileName)))
  );
}

// Teste de fumaça do seed: garante que o app Express foi exportado.
// Novos testes serão adicionados durante os Steps 2, 6 e 7 com auxílio do Copilot.
test('o app backend é exportado', () => {
  assert.ok(app, 'o app deve estar definido');
  assert.strictEqual(typeof app, 'function', 'o app Express deve ser uma função');
});

test('fluxo completo: upload, listagem e download do documento', async () => {
  const initialStorageFiles = await getStorageFileSet();
  const { server, baseUrl } = await startTestServer();
  const uniqueName = `arquivo-${Date.now()}.txt`;

  try {
    const uploadFormData = new FormData();
    uploadFormData.append('owner', 'qa-user');
    uploadFormData.append(
      'file',
      new Blob(['conteudo de teste'], { type: 'text/plain' }),
      uniqueName
    );

    const uploadResponse = await fetch(`${baseUrl}/upload`, {
      method: 'POST',
      body: uploadFormData
    });

    assert.strictEqual(uploadResponse.status, 201);
    const uploadedDocument = await uploadResponse.json();
    assert.ok(uploadedDocument.id);
    assert.strictEqual(uploadedDocument.originalName, uniqueName);
    assert.strictEqual(uploadedDocument.owner, 'qa-user');
    assert.strictEqual(uploadedDocument.mimeType, 'text/plain');
    assert.ok(uploadedDocument.storagePath);

    const listResponse = await fetch(`${baseUrl}/documents`);
    assert.strictEqual(listResponse.status, 200);
    const listedDocuments = await listResponse.json();
    assert.ok(Array.isArray(listedDocuments));

    const listedDocument = listedDocuments.find(
      (document) => document.id === uploadedDocument.id
    );

    assert.ok(listedDocument);
    assert.strictEqual(listedDocument.originalName, uniqueName);

    const downloadResponse = await fetch(
      `${baseUrl}/documents/${uploadedDocument.id}/download`
    );

    assert.strictEqual(downloadResponse.status, 200);
    assert.match(
      downloadResponse.headers.get('content-disposition') || '',
      /attachment/i
    );

    const downloadedContent = await downloadResponse.text();
    assert.strictEqual(downloadedContent, 'conteudo de teste');
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => {
        if (error) {
          reject(error);
          return;
        }

        resolve();
      });
    });

    await removeNewStorageFiles(initialStorageFiles);
  }
});

test('upload continua aceitando campo legado document para compatibilidade', async () => {
  const initialStorageFiles = await getStorageFileSet();
  const { server, baseUrl } = await startTestServer();
  const uniqueName = `arquivo-legado-${Date.now()}.txt`;

  try {
    const uploadFormData = new FormData();
    uploadFormData.append('owner', 'legacy-user');
    uploadFormData.append(
      'document',
      new Blob(['conteudo legado'], { type: 'text/plain' }),
      uniqueName
    );

    const uploadResponse = await fetch(`${baseUrl}/upload`, {
      method: 'POST',
      body: uploadFormData
    });

    assert.strictEqual(uploadResponse.status, 201);
    const uploadedDocument = await uploadResponse.json();
    assert.strictEqual(uploadedDocument.originalName, uniqueName);
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => {
        if (error) {
          reject(error);
          return;
        }

        resolve();
      });
    });

    await removeNewStorageFiles(initialStorageFiles);
  }
});

test('retorna 400 ao enviar upload sem owner', async () => {
  const initialStorageFiles = await getStorageFileSet();
  const { server, baseUrl } = await startTestServer();

  try {
    const uploadFormData = new FormData();
    uploadFormData.append(
      'file',
      new Blob(['conteudo sem owner'], { type: 'text/plain' }),
      'sem-owner.txt'
    );

    const uploadResponse = await fetch(`${baseUrl}/upload`, {
      method: 'POST',
      body: uploadFormData
    });

    assert.strictEqual(uploadResponse.status, 400);
    const responseBody = await uploadResponse.json();
    assert.strictEqual(responseBody.error.code, 'VALIDATION_ERROR');
    assert.match(responseBody.error.message, /campos inválidos/i);
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => {
        if (error) {
          reject(error);
          return;
        }

        resolve();
      });
    });

    await removeNewStorageFiles(initialStorageFiles);
  }
});

test('lista documentos com filtro por owner', async () => {
  const initialStorageFiles = await getStorageFileSet();
  const { server, baseUrl } = await startTestServer();

  async function uploadWithOwner(owner, filename) {
    const formData = new FormData();
    formData.append('owner', owner);
    formData.append(
      'file',
      new Blob([`conteudo-${owner}`], { type: 'text/plain' }),
      filename
    );

    const response = await fetch(`${baseUrl}/upload`, {
      method: 'POST',
      body: formData
    });

    assert.strictEqual(response.status, 201);
    return response.json();
  }

  try {
    const docAna = await uploadWithOwner('ana', `ana-${Date.now()}.txt`);
    await uploadWithOwner('bruno', `bruno-${Date.now()}.txt`);

    const listResponse = await fetch(`${baseUrl}/documents?owner=ana`);
    assert.strictEqual(listResponse.status, 200);

    const listedDocuments = await listResponse.json();
    assert.ok(Array.isArray(listedDocuments));
    assert.strictEqual(listedDocuments.length, 1);
    assert.strictEqual(listedDocuments[0].id, docAna.id);
    assert.strictEqual(listedDocuments[0].owner, 'ana');
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => {
        if (error) {
          reject(error);
          return;
        }

        resolve();
      });
    });

    await removeNewStorageFiles(initialStorageFiles);
  }
});

test('endpoint POST /upload cria documento e retorna 201', async () => {
  const initialStorageFiles = await getStorageFileSet();
  const { server, baseUrl } = await startTestServer();
  const uniqueName = `upload-endpoint-${Date.now()}.txt`;

  try {
    const uploadFormData = new FormData();
    uploadFormData.append('owner', 'endpoint-upload-user');
    uploadFormData.append(
      'file',
      new Blob(['conteudo endpoint upload'], { type: 'text/plain' }),
      uniqueName
    );

    const uploadResponse = await fetch(`${baseUrl}/upload`, {
      method: 'POST',
      body: uploadFormData
    });

    assert.strictEqual(uploadResponse.status, 201);
    const uploadedDocument = await uploadResponse.json();
    assert.ok(uploadedDocument.id);
    assert.strictEqual(uploadedDocument.originalName, uniqueName);
    assert.strictEqual(uploadedDocument.owner, 'endpoint-upload-user');
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => {
        if (error) {
          reject(error);
          return;
        }

        resolve();
      });
    });

    await removeNewStorageFiles(initialStorageFiles);
  }
});

test('endpoint GET /documents lista documentos enviados', async () => {
  const initialStorageFiles = await getStorageFileSet();
  const { server, baseUrl } = await startTestServer();
  const uniqueName = `list-endpoint-${Date.now()}.txt`;

  try {
    const uploadFormData = new FormData();
    uploadFormData.append('owner', 'endpoint-list-user');
    uploadFormData.append(
      'file',
      new Blob(['conteudo endpoint listagem'], { type: 'text/plain' }),
      uniqueName
    );

    const uploadResponse = await fetch(`${baseUrl}/upload`, {
      method: 'POST',
      body: uploadFormData
    });

    assert.strictEqual(uploadResponse.status, 201);
    const uploadedDocument = await uploadResponse.json();

    const listResponse = await fetch(`${baseUrl}/documents`);
    assert.strictEqual(listResponse.status, 200);

    const documents = await listResponse.json();
    assert.ok(Array.isArray(documents));

    const found = documents.find((document) => document.id === uploadedDocument.id);
    assert.ok(found);
    assert.strictEqual(found.originalName, uniqueName);
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => {
        if (error) {
          reject(error);
          return;
        }

        resolve();
      });
    });

    await removeNewStorageFiles(initialStorageFiles);
  }
});

test('endpoint GET /documents/:id/download baixa o arquivo correto', async () => {
  const initialStorageFiles = await getStorageFileSet();
  const { server, baseUrl } = await startTestServer();
  const uniqueName = `download-endpoint-${Date.now()}.txt`;
  const expectedContent = 'conteudo endpoint download';

  try {
    const uploadFormData = new FormData();
    uploadFormData.append('owner', 'endpoint-download-user');
    uploadFormData.append(
      'file',
      new Blob([expectedContent], { type: 'text/plain' }),
      uniqueName
    );

    const uploadResponse = await fetch(`${baseUrl}/upload`, {
      method: 'POST',
      body: uploadFormData
    });

    assert.strictEqual(uploadResponse.status, 201);
    const uploadedDocument = await uploadResponse.json();

    const downloadResponse = await fetch(
      `${baseUrl}/documents/${uploadedDocument.id}/download`
    );

    assert.strictEqual(downloadResponse.status, 200);
    assert.match(
      downloadResponse.headers.get('content-disposition') || '',
      /attachment/i
    );

    const downloadedContent = await downloadResponse.text();
    assert.strictEqual(downloadedContent, expectedContent);
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => {
        if (error) {
          reject(error);
          return;
        }

        resolve();
      });
    });

    await removeNewStorageFiles(initialStorageFiles);
  }
});

test('retorna 404 ao baixar documento inexistente', async () => {
  const { server, baseUrl } = await startTestServer();

  try {
    const response = await fetch(`${baseUrl}/documents/id-inexistente/download`);

    assert.strictEqual(response.status, 404);
    const responseBody = await response.json();
    assert.strictEqual(responseBody.error.code, 'DOCUMENT_NOT_FOUND');
    assert.match(responseBody.error.message, /não encontrado/i);
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => {
        if (error) {
          reject(error);
          return;
        }

        resolve();
      });
    });
  }
});
