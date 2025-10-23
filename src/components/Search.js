// src/components/Search.js
import React, { useState } from 'react';
import api from '../services/api';

function Search() {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const handleSearch = async (e) => {
    e.preventDefault();
    
    if (!searchQuery || searchQuery.length !== 7) {
      alert('Veuillez entrer un numéro PPR valide (7 chiffres)');
      return;
    }

    setLoading(true);
    setHasSearched(true);
    
    try {
      const data = await api.searchDocuments(searchQuery);
      setSearchResults(data);
    } catch (error) {
      console.error('Erreur recherche:', error);
      alert('Erreur lors de la recherche');
      setSearchResults([]);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = (id, filename) => {
    api.downloadDocument(id);
  };

  return (
    <div className="search-container">
      <h3 style={{ marginBottom: '24px' }}>Recherche de documents</h3>
      
      <form onSubmit={handleSearch} className="search-box">
        <input
          type="text"
          className="search-input"
          placeholder="Entrez un numéro PPR (7 chiffres)..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          maxLength="7"
          pattern="\d{7}"
        />
        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? '⏳ Recherche...' : '🔍 Rechercher'}
        </button>
      </form>

      {hasSearched && (
        <div style={{ marginTop: '30px' }}>
          <h4 style={{ marginBottom: '20px' }}>
            Résultats de recherche {searchResults.length > 0 && `(${searchResults.length})`}
          </h4>
          
          {searchResults.length > 0 ? (
            <div className="search-results">
              {searchResults.map(doc => (
                <div key={doc._id} className="result-card">
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: '600', marginBottom: '5px' }}>
                      {doc.original_filename}
                    </div>
                    <div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
                      PPR: {doc.dossier_id?.ppr_number} - {doc.dossier_id?.fonctionnaire_name}
                      <br/>
                      Date: {new Date(doc.upload_date).toLocaleDateString('fr-FR')}
                      {doc.scan_date && (
                        <>
                          <br/>
                          Scanné le: {new Date(doc.scan_date).toLocaleDateString('fr-FR')}
                        </>
                      )}
                      <br/>
                      Taille: {Math.round(doc.file_size / 1024)} KB
                      {doc.quality_score && (
                        <>
                          <br/>
                          Qualité OCR: {doc.quality_score}%
                        </>
                      )}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                    <button 
                      className="btn-primary"
                      onClick={() => handleDownload(doc._id, doc.original_filename)}
                    >
                      📥 Télécharger
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ 
              textAlign: 'center', 
              padding: '40px', 
              background: 'rgba(31, 41, 55, 0.6)',
              borderRadius: '12px',
              color: 'var(--text-secondary)' 
            }}>
              Aucun document trouvé pour le PPR: {searchQuery}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default Search;