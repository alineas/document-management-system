import { useState } from 'react';

export default function UploadComponent({ onUpload, isUploading }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [owner, setOwner] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();

    if (!selectedFile || isUploading) {
      return;
    }

    try {
      await onUpload({
        file: selectedFile,
        owner: owner.trim(),
      });

      setSelectedFile(null);
      setOwner('');
      event.target.reset();
    } catch (error) {
      // O App já exibe o erro para o usuário.
    }
  }

  return (
    <section>
      <h2>Upload de Documento</h2>

      <form onSubmit={handleSubmit}>
        <label htmlFor="document-input">Arquivo</label>
        <input
          id="document-input"
          type="file"
          onChange={(event) => {
            setSelectedFile(event.target.files?.[0] || null);
          }}
          disabled={isUploading}
          required
        />

        <label htmlFor="owner-input">Dono</label>
        <input
          id="owner-input"
          type="text"
          value={owner}
          onChange={(event) => {
            setOwner(event.target.value);
          }}
          disabled={isUploading}
          required
          placeholder="Ex.: maria"
        />

        <button type="submit" disabled={!selectedFile || isUploading}>
          {isUploading ? 'Enviando...' : 'Enviar documento'}
        </button>
      </form>
    </section>
  );
}
