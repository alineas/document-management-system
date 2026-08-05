import { useEffect, useState } from 'react';
import DocumentList from './components/DocumentList';
import UploadComponent from './components/UploadComponent';
import { documentApi } from './services/documentApi';

export default function App() {
  const [documents, setDocuments] = useState([]);
  const [isLoadingDocuments, setIsLoadingDocuments] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  async function loadDocuments() {
    setIsLoadingDocuments(true);
    setErrorMessage('');

    try {
      const response = await documentApi.listDocuments();
      setDocuments(response);
    } catch (error) {
      setErrorMessage(error.message || 'Não foi possível carregar os documentos.');
    } finally {
      setIsLoadingDocuments(false);
    }
  }

  useEffect(() => {
    loadDocuments();
  }, []);

  async function handleUpload({ file, owner }) {
    setIsUploading(true);
    setFeedbackMessage('');
    setErrorMessage('');

    try {
      await documentApi.uploadDocument({ file, owner });
      setFeedbackMessage('Documento enviado com sucesso.');
      await loadDocuments();
    } catch (error) {
      setErrorMessage(error.message || 'Falha ao enviar documento.');
      throw error;
    } finally {
      setIsUploading(false);
    }
  }

  async function handleDownload(documentId, documentName) {
    setFeedbackMessage('');
    setErrorMessage('');

    try {
      const fileBlob = await documentApi.downloadDocument(documentId);
      const objectUrl = URL.createObjectURL(fileBlob);
      const anchor = document.createElement('a');
      anchor.href = objectUrl;
      anchor.download = documentName;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(objectUrl);
      setFeedbackMessage('Download iniciado.');
    } catch (error) {
      setErrorMessage(error.message || 'Falha ao baixar documento.');
    }
  }

  return (
    <main style={{ fontFamily: 'system-ui, sans-serif', padding: '2rem' }}>
      <h1>Document Management System</h1>

      <UploadComponent onUpload={handleUpload} isUploading={isUploading} />

      {feedbackMessage && <p>{feedbackMessage}</p>}
      {errorMessage && <p>{errorMessage}</p>}

      <DocumentList
        documents={documents}
        isLoading={isLoadingDocuments}
        onDownload={handleDownload}
      />
    </main>
  );
}
