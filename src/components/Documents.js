// src/components/Documents.js
import React, { useState, useEffect } from 'react';
import api from '../services/api';

function Documents() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewDocument, setPreviewDocument] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [dossiers, setDossiers] = useState([]);
  const [uploadForm, setUploadForm] = useState({
    dossier_id: '',
    description: ''
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    loadDocuments();
    loadDossiers();
  }, []);

  const loadDocuments = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await api.getDocuments();
      setDocuments(data);
    } catch (error) {
      console.error('Erreur chargement documents:', error);
      setError('Impossible de charger les documents. ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const loadDossiers = async () => {
    try {
      const data = await api.getDossiers();
      setDossiers(data);
    } catch (error) {
      console.error('Erreur chargement dossiers:', error);
      setError('Impossible de charger les dossiers. ' + error.message);
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    setSelectedFile(file);
    setError('');
    
    // Vérifier la taille du fichier (10MB max)
    if (file && file.size > 10 * 1024 * 1024) {
      setError('Le fichier est trop volumineux (maximum 10MB)');
      setSelectedFile(null);
      e.target.value = '';
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    
    if (!selectedFile || !uploadForm.dossier_id) {
      setError('Veuillez sélectionner un fichier et un dossier');
      return;
    }

    const formData = new FormData();
    formData.append('file', selectedFile);
    formData.append('dossier_id', uploadForm.dossier_id);
    formData.append('description', uploadForm.description);

    try {
      setUploading(true);
      setError('');
      setSuccess('');
      
      await api.uploadDocument(formData);
      
      setSuccess('Document uploadé avec succès !');
      setShowUploadModal(false);
      setSelectedFile(null);
      setUploadForm({ dossier_id: '', description: '' });
      
      // Recharger les documents
      await loadDocuments();
      
      // Effacer le message de succès après 3 secondes
      setTimeout(() => setSuccess(''), 3000);
      
    } catch (error) {
      console.error('Erreur upload:', error);
      setError('Erreur lors de l\'upload: ' + error.message);
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (id, filename) => {
    try {
      setError('');
      await api.downloadDocument(id, filename);
    } catch (error) {
      console.error('Erreur téléchargement:', error);
      setError('Erreur lors du téléchargement: ' + error.message);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer ce document ?')) {
      try {
        setError('');
        await api.deleteDocument(id);
        setSuccess('Document supprimé avec succès !');
        await loadDocuments();
        
        // Effacer le message de succès après 3 secondes
        setTimeout(() => setSuccess(''), 3000);
        
      } catch (error) {
        console.error('Erreur suppression:', error);
        setError('Erreur lors de la suppression: ' + error.message);
      }
    }
  };

  // Nouvelle fonction pour visualiser un document
  const handlePreview = async (document) => {
    try {
      setPreviewLoading(true);
      setError('');
      
      // Récupérer l'URL de prévisualisation du document
      const previewUrl = await api.getDocumentPreviewUrl(document._id);
      
      setPreviewDocument({
        ...document,
        previewUrl: previewUrl
      });
      setShowPreviewModal(true);
      
    } catch (error) {
      console.error('Erreur prévisualisation:', error);
      setError('Erreur lors de la prévisualisation: ' + error.message);
    } finally {
      setPreviewLoading(false);
    }
  };

  // Nouvelle fonction pour imprimer un document
  const handlePrint = async (document) => {
    try {
      setError('');
      
      // Obtenir l'URL d'impression spécifique
      const printUrl = await api.getDocumentPrintUrl(document._id);
      const printWindow = window.open(printUrl, '_blank');
      
      // Pour les PDFs et images, l'impression se lance automatiquement
      if (!printWindow) {
        setError('Impossible d\'ouvrir la fenêtre d\'impression. Vérifiez les paramètres de votre navigateur.');
      }
      
    } catch (error) {
      console.error('Erreur impression:', error);
      setError('Erreur lors de l\'impression: ' + error.message);
    }
  };

  // Fonction pour déterminer le type de prévisualisation
  const getPreviewComponent = (document) => {
    if (!document?.previewUrl) return null;
    
    const mimeType = document.mime_type?.toLowerCase() || '';
    
    if (mimeType.includes('pdf')) {
      return (
        <iframe
          src={document.previewUrl}
          style={{
            width: '100%',
            height: '600px',
            border: 'none',
            borderRadius: '8px'
          }}
          title="Prévisualisation PDF"
        />
      );
    } else if (mimeType.includes('image')) {
      return (
        <img
          src={document.previewUrl}
          alt="Prévisualisation"
          style={{
            width: '100%',
            height: 'auto',
            maxHeight: '600px',
            objectFit: 'contain',
            borderRadius: '8px'
          }}
        />
      );
    } else if (mimeType.includes('word') || mimeType.includes('document')) {
      return (
        <div style={{
          padding: '20px',
          background: '#f9fafb',
          borderRadius: '8px',
          minHeight: '400px'
        }}>
          <p style={{ marginBottom: '20px' }}>
            📄 Prévisualisation non disponible pour ce type de document.
          </p>
          <button 
            className="btn-primary"
            onClick={() => handleDownload(document._id, document.original_filename)}
          >
            📥 Télécharger pour visualiser
          </button>
        </div>
      );
    }
    
    return (
      <div style={{
        padding: '20px',
        background: '#f9fafb',
        borderRadius: '8px',
        textAlign: 'center'
      }}>
        <p>Type de fichier non supporté pour la prévisualisation</p>
      </div>
    );
  };

  if (loading) {
    return <div className="loading-spinner">Chargement des documents...</div>;
  }

  return (
    <div>
      {/* Messages d'erreur et de succès */}
      {error && (
        <div style={{
          background: '#fee2e2',
          color: '#dc2626',
          padding: '12px',
          borderRadius: '8px',
          marginBottom: '20px',
          border: '1px solid #fecaca'
        }}>
          ⚠️ {error}
        </div>
      )}
      
      {success && (
        <div style={{
          background: '#d1fae5',
          color: '#059669',
          padding: '12px',
          borderRadius: '8px',
          marginBottom: '20px',
          border: '1px solid #a7f3d0'
        }}>
          ✅ {success}
        </div>
      )}

      <div style={{ marginBottom: '20px', textAlign: 'right' }}>
        <button 
          className="btn-primary" 
          onClick={() => setShowUploadModal(true)}
          disabled={uploading}
        >
          📤 {uploading ? 'Upload en cours...' : 'Uploader un document'}
        </button>
      </div>

      {documents.length === 0 ? (
        <div style={{ 
          textAlign: 'center', 
          padding: '40px', 
          color: 'var(--text-secondary)' 
        }}>
          Aucun document trouvé
        </div>
      ) : (
        <div className="documents-grid">
          {documents.map(doc => (
            <div className="document-card" key={doc._id}>
              <div className="document-icon">
                {doc.mime_type?.includes('pdf') ? '📕' : 
                 doc.mime_type?.includes('image') ? '🖼️' : 
                 doc.mime_type?.includes('word') ? '📘' : '📄'}
              </div>
              <div className="document-title" title={doc.original_filename}>
                {doc.original_filename}
              </div>
              <div className="document-meta">
                PPR: {doc.dossier_id?.ppr_number || 'N/A'}<br/>
                {doc.dossier_id?.fonctionnaire_name || 'N/A'}<br/>
                {Math.round(doc.file_size / 1024)} KB<br/>
                {new Date(doc.upload_date).toLocaleDateString('fr-FR')}
              </div>
              
              {/* Boutons d'action */}
              <div style={{ 
                marginTop: '10px', 
                display: 'flex', 
                flexDirection: 'column',
                gap: '5px' 
              }}>
                {/* Première ligne de boutons */}
                <div style={{ display: 'flex', gap: '5px' }}>
                  <button 
                    className="btn-action"
                    style={{ 
                      flex: 1, 
                      padding: '6px', 
                      fontSize: '12px',
                      background: '#3b82f6',
                      color: 'white',
                      border: 'none',
                      borderRadius: '6px',
                      cursor: 'pointer'
                    }}
                    onClick={() => handlePreview(doc)}
                    disabled={previewLoading}
                    title="Visualiser"
                  >
                    👁️ Voir
                  </button>
                  <button 
                    className="btn-action"
                    style={{ 
                      flex: 1, 
                      padding: '6px', 
                      fontSize: '12px',
                      background: '#10b981',
                      color: 'white',
                      border: 'none',
                      borderRadius: '6px',
                      cursor: 'pointer'
                    }}
                    onClick={() => handlePrint(doc)}
                    title="Imprimer"
                  >
                    🖨️ Imprimer
                  </button>
                </div>
                
                {/* Deuxième ligne de boutons */}
                <div style={{ display: 'flex', gap: '5px' }}>
                  <button 
                    className="btn-primary" 
                    style={{ 
                      flex: 1, 
                      padding: '6px', 
                      fontSize: '12px' 
                    }}
                    onClick={() => handleDownload(doc._id, doc.original_filename)}
                    disabled={uploading}
                    title="Télécharger"
                  >
                    📥 Télécharger
                  </button>
                  <button 
                    style={{ 
                      flex: 1, 
                      padding: '6px', 
                      fontSize: '12px', 
                      background: '#ef4444', 
                      color: 'white', 
                      border: 'none', 
                      borderRadius: '6px', 
                      cursor: 'pointer',
                      opacity: uploading ? 0.5 : 1
                    }}
                    onClick={() => handleDelete(doc._id)}
                    disabled={uploading}
                    title="Supprimer"
                  >
                    🗑️ Supprimer
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal de prévisualisation */}
      {showPreviewModal && previewDocument && (
        <div className="modal active">
          <div className="modal-content" style={{ maxWidth: '90%', width: '900px' }}>
            <div className="modal-header">
              <h3>📄 {previewDocument.original_filename}</h3>
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                <button
                  className="btn-action"
                  style={{
                    padding: '8px 16px',
                    background: '#10b981',
                    color: 'white',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: 'pointer'
                  }}
                  onClick={() => handlePrint(previewDocument)}
                >
                  🖨️ Imprimer
                </button>
                <button
                  className="btn-primary"
                  style={{ padding: '8px 16px' }}
                  onClick={() => handleDownload(previewDocument._id, previewDocument.original_filename)}
                >
                  📥 Télécharger
                </button>
                <button 
                  className="modal-close" 
                  onClick={() => {
                    setShowPreviewModal(false);
                    setPreviewDocument(null);
                  }}
                >
                  ×
                </button>
              </div>
            </div>
            
            <div style={{ padding: '20px' }}>
              {/* Informations du document */}
              <div style={{
                background: '#f9fafb',
                padding: '12px',
                borderRadius: '8px',
                marginBottom: '20px',
                fontSize: '14px'
              }}>
                <strong>Dossier:</strong> {previewDocument.dossier_id?.ppr_number} - {previewDocument.dossier_id?.fonctionnaire_name}<br/>
                <strong>Taille:</strong> {Math.round(previewDocument.file_size / 1024)} KB<br/>
                <strong>Date:</strong> {new Date(previewDocument.upload_date).toLocaleString('fr-FR')}
                {previewDocument.pages_count && (
                  <><br/><strong>Pages:</strong> {previewDocument.pages_count}</>
                )}
              </div>
              
              {/* Zone de prévisualisation */}
              {previewLoading ? (
                <div style={{ textAlign: 'center', padding: '40px' }}>
                  Chargement de la prévisualisation...
                </div>
              ) : (
                getPreviewComponent(previewDocument)
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal d'upload existant */}
      {showUploadModal && (
        <div className="modal active">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Uploader un Document</h3>
              <button 
                className="modal-close" 
                onClick={() => setShowUploadModal(false)}
                disabled={uploading}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleUpload} style={{ padding: '20px' }}>
              <div className="form-group">
                <label className="form-label">Fichier *</label>
                <input 
                  type="file" 
                  className="form-input" 
                  onChange={handleFileSelect}
                  accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                  required
                  disabled={uploading}
                />
                {selectedFile && (
                  <div style={{ 
                    marginTop: '10px', 
                    color: 'var(--text-secondary)', 
                    fontSize: '14px' 
                  }}>
                    Fichier sélectionné: {selectedFile.name} ({Math.round(selectedFile.size / 1024)} KB)
                  </div>
                )}
              </div>

              <div className="form-group">
                <label className="form-label">Dossier *</label>
                <select 
                  className="form-input" 
                  value={uploadForm.dossier_id}
                  onChange={(e) => setUploadForm({...uploadForm, dossier_id: e.target.value})}
                  required
                  disabled={uploading}
                >
                  <option value="">Sélectionner un dossier</option>
                  {dossiers.map(dossier => (
                    <option key={dossier._id} value={dossier._id}>
                      {dossier.ppr_number} - {dossier.fonctionnaire_name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Description (optionnel)</label>
                <textarea 
                  className="form-input" 
                  value={uploadForm.description}
                  onChange={(e) => setUploadForm({...uploadForm, description: e.target.value})}
                  rows="3"
                  disabled={uploading}
                  placeholder="Ajoutez une description pour ce document..."
                />
              </div>

              <button 
                type="submit" 
                className="btn"
                disabled={uploading || !selectedFile || !uploadForm.dossier_id}
                style={{
                  opacity: (uploading || !selectedFile || !uploadForm.dossier_id) ? 0.5 : 1,
                  cursor: (uploading || !selectedFile || !uploadForm.dossier_id) ? 'not-allowed' : 'pointer'
                }}
              >
                {uploading ? 'Upload en cours...' : 'Uploader'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Documents;