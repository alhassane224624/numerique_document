// src/components/Emplacements.js
import React, { useState, useEffect } from 'react';
import api from '../services/api';

function Emplacements() {
  const [emplacements, setEmplacements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    capacity: 400
  });

  useEffect(() => {
    loadEmplacements();
  }, []);

  const loadEmplacements = async () => {
    try {
      setLoading(true);
      const data = await api.getEmplacements();
      setEmplacements(data);
    } catch (error) {
      console.error('Erreur chargement emplacements:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await api.updateEmplacement(editingId, formData);
        alert('Emplacement modifié avec succès');
      } else {
        await api.createEmplacement(formData);
        alert('Emplacement créé avec succès (4 armoires ajoutées automatiquement)');
      }
      setShowModal(false);
      resetForm();
      loadEmplacements();
    } catch (error) {
      alert(error.message || 'Erreur lors de l\'opération');
    }
  };

  const handleEdit = (emplacement) => {
    setFormData({
      name: emplacement.name,
      description: emplacement.description,
      capacity: emplacement.capacity
    });
    setEditingId(emplacement._id);
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Êtes-vous sûr ? Cela supprimera aussi les armoires vides.')) {
      try {
        await api.deleteEmplacement(id);
        alert('Emplacement supprimé');
        loadEmplacements();
      } catch (error) {
        alert(error.message || 'Erreur lors de la suppression');
      }
    }
  };

  const resetForm = () => {
    setFormData({ name: '', description: '', capacity: 400 });
    setEditingId(null);
  };

  if (loading) {
    return <div className="loading-spinner"></div>;
  }

  return (
    <div>
      <div className="table-container">
        <div className="table-header">
          <h3>Gestion des emplacements</h3>
          <button className="btn-primary" onClick={() => setShowModal(true)}>
            + Nouvel emplacement
          </button>
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th>Nom</th>
              <th>Description</th>
              <th>Capacité</th>
              <th>Armoires</th>
              <th>Statut</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {emplacements.map(emp => (
              <tr key={emp._id}>
                <td><strong>{emp.name}</strong></td>
                <td>{emp.description || '-'}</td>
                <td>{emp.capacity}</td>
                <td>{emp.armoire_count || 0}/4</td>
                <td>
                  <span className={`badge ${emp.is_active ? 'active' : 'inactive'}`}>
                    {emp.is_active ? 'Actif' : 'Inactif'}
                  </span>
                </td>
                <td>
                  <button 
                    className="btn-primary" 
                    style={{ padding: '4px 8px', fontSize: '12px', marginRight: '5px' }}
                    onClick={() => handleEdit(emp)}
                  >
                    Modifier
                  </button>
                  <button 
                    style={{ 
                      padding: '4px 8px', 
                      fontSize: '12px', 
                      background: '#ef4444',
                      color: 'white',
                      border: 'none',
                      borderRadius: '6px',
                      cursor: 'pointer'
                    }}
                    onClick={() => handleDelete(emp._id)}
                  >
                    Supprimer
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="modal active">
          <div className="modal-content">
            <div className="modal-header">
              <h3>{editingId ? 'Modifier' : 'Nouvel'} Emplacement</h3>
              <button className="modal-close" onClick={() => {
                setShowModal(false);
                resetForm();
              }}>×</button>
            </div>
            <form onSubmit={handleSubmit} style={{ padding: '20px' }}>
              <div className="form-group">
                <label className="form-label">Nom</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-input"
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  rows="3"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Capacité totale</label>
                <input
                  type="number"
                  className="form-input"
                  value={formData.capacity}
                  onChange={(e) => setFormData({...formData, capacity: e.target.value})}
                  min="100"
                  required
                />
              </div>
              {!editingId && (
                <div style={{ 
                  padding: '10px', 
                  background: 'rgba(37, 99, 235, 0.1)', 
                  borderRadius: '8px',
                  marginBottom: '20px',
                  color: 'var(--primary)'
                }}>
                  ℹ️ 4 armoires (A, B, C, D) seront créées automatiquement
                </div>
              )}
              <button type="submit" className="btn">
                {editingId ? 'Modifier' : 'Créer'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Emplacements;