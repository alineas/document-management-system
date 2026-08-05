const API_PREFIX = '/api';

async function parseErrorResponse(response) {
  try {
    const data = await response.json();
    if (data?.error && typeof data.error.message === 'string') {
      return data.error.message;
    }

    if (data && typeof data.message === 'string') {
      return data.message;
    }
  } catch (error) {
    // Ignora erros de parse e usa fallback abaixo.
  }

  return `Erro HTTP ${response.status}`;
}

async function uploadDocument({ file, owner }) {
  const formData = new FormData();
  formData.append('file', file);

  if (owner) {
    formData.append('owner', owner);
  }

  const response = await fetch(`${API_PREFIX}/upload`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    throw new Error(await parseErrorResponse(response));
  }

  return response.json();
}

async function listDocuments() {
  const response = await fetch(`${API_PREFIX}/documents`);

  if (!response.ok) {
    throw new Error(await parseErrorResponse(response));
  }

  return response.json();
}

async function downloadDocument(documentId) {
  const response = await fetch(`${API_PREFIX}/documents/${documentId}/download`);

  if (!response.ok) {
    throw new Error(await parseErrorResponse(response));
  }

  return response.blob();
}

export const documentApi = {
  uploadDocument,
  listDocuments,
  downloadDocument,
};
