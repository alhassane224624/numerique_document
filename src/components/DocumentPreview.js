// src/components/DocumentPreview.js
import React, { useState, useEffect } from 'react';
import api from '../services/api';

function DocumentPreview({ documentId, onClose, onPrint, onDownload }) {
  const [document, setDocument] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');

  useEffect(() => {
    if (documentId) {
      loadDocument();
    }
  }, [documentId]);

  const loadDocument = async () => {
    try {
      setLoading(true);
      setError('');
      
      // Charger les métadonnées du document
      const doc = await api.getDocument(documentId);
      setDocument(doc);
      
      // Générer l'URL de prévisualisation
      await generatePreviewUrl();
      
    } catch (error) {
      console.error('Erreur chargement document:', error);
      setError('Impossible de charger le document: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const generatePreviewUrl = async () => {
    try {
      const token = localStorage.getItem('token');
      // CORRECTION: utiliser /preview au lieu de /download
      const response = await fetch(`http://localhost:8000/api/upload/preview/${documentId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        setPreviewUrl(url);
      } else {
        console.error('Erreur réponse:', response.status);
        setError('Impossible de charger la prévisualisation');
      }
    } catch (error) {
      console.error('Erreur génération preview:', error);
      setError('Erreur: ' + error.message);
    }
  };

  const handlePrint = () => {
    if (onPrint && document) {
      onPrint(document._id, document.original_filename);
    }
  };

  const handleDownload = () => {
    if (onDownload && document) {
      onDownload(document._id, document.original_filename);
    }
  };

  const renderPreview = () => {
    if (!document || !previewUrl) return null;

    const mimeType = document.mime_type;

    if (mimeType === 'application/pdf') {
      return (
        <iframe
          src={previewUrl}
          style={{
            width: '100%',
            height: '500px',
            border: '1px solid #ddd',
            borderRadius: '8px'
          }}
          title={document.original_filename}
        />
      );
    } else if (mimeType.startsWith('image/')) {
      return (
        <img
          src={previewUrl}
          alt={document.original_filename}
          style={{
            maxWidth: '100%',
            maxHeight: '500px',
            height: 'auto',
            border: '1px solid #ddd',
            borderRadius: '8px',
            display: 'block',
            margin: '0 auto'
          }}
        />
      );
    } else {
      return (
        <div style={{
          padding: '40px',
          textAlign: 'center',
          background: '#f8f9fa',
          borderRadius: '8px',
          border: '1px solid #ddd'
        }}>
          <div style={{ fontSize: '48px', marginBottom: '20px' }}>📄</div>
          <h3>{document.original_filename}</h3>
          <p>Type: {mimeType}</p>
          <p>Taille: {Math.round(document.file_size / 1024)} KB</p>
          <p>Prévisualisation non disponible pour ce type de fichier</p>
        </div>
      );
    }
  };

  if (loading) {
    return (
      <div className="modal active">
        <div className="modal-content" style={{ maxWidth: '90vw', maxHeight: '90vh' }}>
          <div style={{ padding: '40px', textAlign: 'center' }}>
            <div className="loading-spinner">Chargement du document...</div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="modal active">
        <div className="modal-content">
          <div className="modal-header">
            <h3>Erreur</h3>
            <button className="modal-close" onClick={onClose}>×</button>
          </div>
          <div style={{ padding: '20px', textAlign: 'center', color: '#dc2626' }}>
            {error}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="modal active">
      <div className="modal-content" style={{ 
        maxWidth: '90vw', 
        maxHeight: '90vh',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column'
      }}>
        <div className="modal-header">
          <h3>Prévisualisation - {document?.original_filename}</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        
        <div style={{ 
          padding: '20px',
          borderBottom: '1px solid #eee',
          display: 'flex',
          gap: '10px',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap'
        }}>
          <div style={{ fontSize: '14px', color: '#666' }}>
            <strong>PPR:</strong> {document?.dossier_id?.ppr_number} | 
            <strong> Fonctionnaire:</strong> {document?.dossier_id?.fonctionnaire_name} | 
            <strong> Taille:</strong> {Math.round(document?.file_size / 1024)} KB | 
            <strong> Type:</strong> {document?.mime_type}
          </div>
          
          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              style={{
                background: '#10b981',
                color: 'white',
                border: 'none',
                padding: '8px 16px',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '14px'
              }}
              onClick={handlePrint}
            >
              🖨️ Imprimer
            </button>
            <button
              style={{
                background: '#3b82f6',
                color: 'white',
                border: 'none',
                padding: '8px 16px',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '14px'
              }}
              onClick={handleDownload}
            >
              📥 Télécharger
            </button>
          </div>
        </div>

        <div style={{ 
          padding: '20px',
          flex: 1,
          overflow: 'auto',
          textAlign: 'center'
        }}>
          {renderPreview()}
        </div>
      </div>
    </div>
  );
}

export default DocumentPreview;