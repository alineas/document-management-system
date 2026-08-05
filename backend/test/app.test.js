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
      'document',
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

test('retorna 404 ao baixar documento inexistente', async () => {
  const { server, baseUrl } = await startTestServer();

  try {
    const response = await fetch(`${baseUrl}/documents/id-inexistente/download`);

    assert.strictEqual(response.status, 404);
    const responseBody = await response.json();
    assert.match(responseBody.message, /não encontrado/i);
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
