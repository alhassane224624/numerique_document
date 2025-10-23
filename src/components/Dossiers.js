import React, { useState, useEffect } from 'react';
import api from '../services/api';

function Dossiers() {
  const [dossiers, setDossiers] = useState([]);
  const [armoires, setArmoires] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    ppr_number: '',
    fonctionnaire_name: '',
    armoire_id: ''
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [dossiersData, armoiresData] = await Promise.all([
        api.getDossiers(),
        api.getArmoiresDisponibles()
      ]);
      setDossiers(dossiersData);
      setArmoires(armoiresData);
    } catch (error) {
      console.error('Erreur:', error);
      setDossiers([]);
      setArmoires([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.createDossier(formData);
      alert('Dossier créé');
      setShowModal(false);
      setFormData({ ppr_number: '', fonctionnaire_name: '', armoire_id: '' });
      loadData();
    } catch (error) {
      alert(error.message || 'Erreur');
    }
  };

  if (loading) return <div className="loading-spinner"></div>;

  return (
    <div>
      <div className="table-container">
        <div className="table-header">
          <h3>Dossiers ({dossiers.length})</h3>
          <button className="btn-primary" onClick={() => setShowModal(true)}>
            + Nouveau dossier
          </button>
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th>PPR</th>
              <th>Nom</th>
              <th>Documents</th>
              <th>Emplacement</th>
              <th>Armoire</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody>
            {dossiers.map(dossier => (
              <tr key={dossier._id}>
                <td><strong>{dossier.ppr_number}</strong></td>
                <td>{dossier.fonctionnaire_name}</td>
                <td>{dossier.total_documents || 0}</td>
                <td>{dossier.armoire_id?.emplacement_id?.name || '-'}</td>
                <td>{dossier.armoire_id?.letter || '-'}</td>
                <td>{new Date(dossier.created_at).toLocaleDateString('fr-FR')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="modal active">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Nouveau Dossier</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit} style={{ padding: '20px' }}>
              <div className="form-group">
                <label className="form-label">PPR (7 chiffres)</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.ppr_number}
                  onChange={(e) => setFormData({...formData, ppr_number: e.target.value})}
                  maxLength="7"
                  pattern="\d{7}"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Nom</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.fonctionnaire_name}
                  onChange={(e) => setFormData({...formData, fonctionnaire_name: e.target.value})}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Armoire</label>
                <select
                  className="form-input"
                  value={formData.armoire_id}
                  onChange={(e) => setFormData({...formData, armoire_id: e.target.value})}
                  required
                >
                  <option value="">Choisir...</option>
                  {armoires.map(arm => (
                    <option key={arm._id} value={arm._id}>
                      {arm.emplacement_id?.name} - {arm.letter} ({arm.current_count}/{arm.max_capacity})
                    </option>
                  ))}
                </select>
              </div>
              <button type="submit" className="btn">Créer</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Dossiers;