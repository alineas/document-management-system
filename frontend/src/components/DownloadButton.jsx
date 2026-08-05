export default function DownloadButton({ documentId, documentName, onDownload, disabled }) {
  return (
    <button
      type="button"
      onClick={() => onDownload(documentId, documentName)}
      disabled={disabled}
    >
      Baixar
    </button>
  );
}
