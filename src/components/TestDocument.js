// src/components/TestDocument.js
// Composant de test pour vérifier le fonctionnement de l'impression et de la visualisation

import React, { useState, useEffect } from 'react';

function TestDocument() {
  const [documents, setDocuments] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const API_URL = 'http://localhost:8000/api';

  useEffect(() => {
    testDocumentsFetch();
  }, []);

  // Test de récupération des documents
  const testDocumentsFetch = async () => {
    try {
      const token = localStorage.getItem('token');
      console.log('📌 Token présent:', !!token);
      
      const response = await fetch(`${API_URL}/documents`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      console.log('📌 Statut réponse:', response.status);
      
      if (response.ok) {
        const data = await response.json();
        console.log('📌 Documents récupérés:', data);
        setDocuments(data);
      } else {
        const error = await response.json();
        console.error('❌ Erreur:', error);
        setError(error.message);
      }
    } catch (err) {
      console.error('❌ Erreur réseau:', err);
      setError('Erreur réseau: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Test de prévisualisation
  const testPreview = async (documentId) => {
    try {
      console.log('🔍 Test prévisualisation pour document:', documentId);
      
      const token = localStorage.getItem('token');
      const previewUrl = `${API_URL}/upload/preview/${documentId}?token=${encodeURIComponent(token)}`;
      
      console.log('🔍 URL de prévisualisation:', previewUrl);
      
      // Test de l'URL
      const response = await fetch(previewUrl, {
        method: 'HEAD'
      });
      
      console.log('🔍 Statut prévisualisation:', response.status);
      console.log('🔍 Headers:', Object.fromEntries(response.headers.entries()));
      
      if (response.ok) {
        // Ouvrir dans une nouvelle fenêtre
        const previewWindow = window.open(previewUrl, '_blank');
        if (previewWindow) {
          console.log('✅ Fenêtre de prévisualisation ouverte');
        } else {
          console.error('❌ Impossible d\'ouvrir la fenêtre - vérifiez le bloqueur de popup');
        }
      } else {
        console.error('❌ Erreur prévisualisation:', response.status);
      }
      
    } catch (err) {
      console.error('❌ Erreur test prévisualisation:', err);
    }
  };

  // Test d'impression
  const testPrint = async (documentId) => {
    try {
      console.log('🖨️ Test impression pour document:', documentId);
      
      const token = localStorage.getItem('token');
      const printUrl = `${API_URL}/upload/print/${documentId}?token=${encodeURIComponent(token)}`;
      
      console.log('🖨️ URL d\'impression:', printUrl);
      
      // Test de l'URL
      const response = await fetch(printUrl, {
        method: 'HEAD'
      });
      
      console.log('🖨️ Statut impression:', response.status);
      
      if (response.ok) {
        // Ouvrir dans une nouvelle fenêtre
        const printWindow = window.open(printUrl, '_blank');
        if (printWindow) {
          console.log('✅ Fenêtre d\'impression ouverte');
        } else {
          console.error('❌ Impossible d\'ouvrir la fenêtre - vérifiez le bloqueur de popup');
        }
      } else {
        console.error('❌ Erreur impression:', response.status);
      }
      
    } catch (err) {
      console.error('❌ Erreur test impression:', err);
    }
  };

  // Test de téléchargement
  const testDownload = async (documentId, filename) => {
    try {
      console.log('📥 Test téléchargement pour document:', documentId);
      
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/upload/download/${documentId}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      console.log('📥 Statut téléchargement:', response.status);
      
      if (response.ok) {
        const blob = await response.blob();
        console.log('📥 Taille du fichier:', blob.size);
        
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename || 'document';
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        
        console.log('✅ Téléchargement lancé');
      } else {
        console.error('❌ Erreur téléchargement:', response.status);
      }
      
    } catch (err) {
      console.error('❌ Erreur test téléchargement:', err);
    }
  };

  // Test complet d'un document
  const runAllTests = async (document) => {
    console.log('🚀 === DÉBUT DES TESTS POUR LE DOCUMENT ===');
    console.log('📄 Document:', document);
    
    // Test 1: Prévisualisation
    console.log('\n--- Test 1: Prévisualisation ---');
    await testPreview(document._id);
    
    // Attendre 2 secondes entre les tests
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Test 2: Impression
    console.log('\n--- Test 2: Impression ---');
    await testPrint(document._id);
    
    // Attendre 2 secondes
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Test 3: Téléchargement
    console.log('\n--- Test 3: Téléchargement ---');
    await testDownload(document._id, document.original_filename);
    
    console.log('\n🏁 === FIN DES TESTS ===\n');
  };

  if (loading) {
    return <div>Chargement des documents de test...</div>;
  }

  return (
    <div style={{ padding: '20px' }}>
      <h2>🧪 Page de Test - Documents</h2>
      
      {error && (
        <div style={{
          background: '#fee2e2',
          color: '#dc2626',
          padding: '12px',
          borderRadius: '8px',
          marginBottom: '20px'
        }}>
          ⚠️ {error}
        </div>
      )}
      
      <div style={{
        background: '#f0f9ff',
        padding: '15px',
        borderRadius: '8px',
        marginBottom: '20px'
      }}>
        <h3>Instructions de test:</h3>
        <ol>
          <li>Ouvrez la console du navigateur (F12)</li>
          <li>Cliquez sur les boutons pour tester chaque fonctionnalité</li>
          <li>Vérifiez les logs dans la console</li>
          <li>Assurez-vous que les popups ne sont pas bloqués</li>
        </ol>
      </div>
      
      <div style={{
        background: '#fff',
        padding: '15px',
        borderRadius: '8px',
        marginBottom: '20px'
      }}>
        <h3>Informations système:</h3>
        <p>📍 API URL: {API_URL}</p>
        <p>🔑 Token présent: {localStorage.getItem('token') ? '✅ Oui' : '❌ Non'}</p>
        <p>📊 Nombre de documents: {documents.length}</p>
      </div>
      
      {documents.length === 0 ? (
        <div style={{
          textAlign: 'center',
          padding: '40px',
          background: '#f9fafb',
          borderRadius: '8px'
        }}>
          Aucun document trouvé pour les tests
        </div>
      ) : (
        <div>
          <h3>Documents disponibles pour test:</h3>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: '#f3f4f6' }}>
                <th style={{ padding: '10px', textAlign: 'left', border: '1px solid #e5e7eb' }}>ID</th>
                <th style={{ padding: '10px', textAlign: 'left', border: '1px solid #e5e7eb' }}>Nom</th>
                <th style={{ padding: '10px', textAlign: 'left', border: '1px solid #e5e7eb' }}>Type</th>
                <th style={{ padding: '10px', textAlign: 'left', border: '1px solid #e5e7eb' }}>Taille</th>
                <th style={{ padding: '10px', textAlign: 'center', border: '1px solid #e5e7eb' }}>Actions de test</th>
              </tr>
            </thead>
            <tbody>
              {documents.map(doc => (
                <tr key={doc._id}>
                  <td style={{ padding: '10px', border: '1px solid #e5e7eb', fontSize: '12px' }}>
                    {doc._id}
                  </td>
                  <td style={{ padding: '10px', border: '1px solid #e5e7eb' }}>
                    {doc.original_filename}
                  </td>
                  <td style={{ padding: '10px', border: '1px solid #e5e7eb' }}>
                    {doc.mime_type}
                  </td>
                  <td style={{ padding: '10px', border: '1px solid #e5e7eb' }}>
                    {Math.round(doc.file_size / 1024)} KB
                  </td>
                  <td style={{ padding: '10px', border: '1px solid #e5e7eb', textAlign: 'center' }}>
                    <button
                      onClick={() => testPreview(doc._id)}
                      style={{
                        margin: '2px',
                        padding: '5px 10px',
                        background: '#3b82f6',
                        color: 'white',
                        border: 'none',
                        borderRadius: '4px',
                        cursor: 'pointer'
                      }}
                    >
                      👁️ Tester Voir
                    </button>
                    <button
                      onClick={() => testPrint(doc._id)}
                      style={{
                        margin: '2px',
                        padding: '5px 10px',
                        background: '#10b981',
                        color: 'white',
                        border: 'none',
                        borderRadius: '4px',
                        cursor: 'pointer'
                      }}
                    >
                      🖨️ Tester Imprimer
                    </button>
                    <button
                      onClick={() => testDownload(doc._id, doc.original_filename)}
                      style={{
                        margin: '2px',
                        padding: '5px 10px',
                        background: '#6366f1',
                        color: 'white',
                        border: 'none',
                        borderRadius: '4px',
                        cursor: 'pointer'
                      }}
                    >
                      📥 Tester Télécharger
                    </button>
                    <button
                      onClick={() => runAllTests(doc)}
                      style={{
                        margin: '2px',
                        padding: '5px 10px',
                        background: '#f59e0b',
                        color: 'white',
                        border: 'none',
                        borderRadius: '4px',
                        cursor: 'pointer'
                      }}
                    >
                      🚀 Tous les tests
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      
      <div style={{
        marginTop: '30px',
        padding: '15px',
        background: '#fef3c7',
        borderRadius: '8px'
      }}>
        <h4>🔧 Dépannage:</h4>
        <ul>
          <li>Si "Voir" ne fonctionne pas → Vérifiez que le fichier existe sur le serveur</li>
          <li>Si "Imprimer" ne fonctionne pas → Vérifiez le type MIME du document</li>
          <li>Si les fenêtres ne s'ouvrent pas → Désactivez le bloqueur de popups</li>
          <li>Si erreur 401 → Reconnectez-vous pour obtenir un nouveau token</li>
          <li>Si erreur 404 → Vérifiez que le document existe dans MongoDB</li>
        </ul>
      </div>
    </div>
  );
}

export default TestDocument;