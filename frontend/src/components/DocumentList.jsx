import DownloadButton from './DownloadButton';

function formatFileSize(bytes) {
  if (!Number.isFinite(bytes)) {
    return '-';
  }

  if (bytes < 1024) {
    return `${bytes} B`;
  }

  const kilobytes = bytes / 1024;

  if (kilobytes < 1024) {
    return `${kilobytes.toFixed(1)} KB`;
  }

  const megabytes = kilobytes / 1024;
  return `${megabytes.toFixed(1)} MB`;
}

function formatDate(value) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '-';
  }

  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(date);
}

export default function DocumentList({ documents, isLoading, onDownload }) {
  return (
    <section>
      <h2>Documentos</h2>

      {isLoading && <p>Carregando lista...</p>}

      {!isLoading && documents.length === 0 && <p>Nenhum documento enviado ainda.</p>}

      {!isLoading && documents.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Nome</th>
              <th>Tamanho</th>
              <th>Upload</th>
              <th>Dono</th>
              <th>Ação</th>
            </tr>
          </thead>

          <tbody>
            {documents.map((document) => (
              <tr key={document.id}>
                <td>{document.originalName}</td>
                <td>{formatFileSize(document.size)}</td>
                <td>{formatDate(document.uploadedAt)}</td>
                <td>{document.owner}</td>
                <td>
                  <DownloadButton
                    documentId={document.id}
                    documentName={document.originalName}
                    onDownload={onDownload}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
