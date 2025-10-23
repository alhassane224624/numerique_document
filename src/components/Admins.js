// src/components/Admins.js
import React, { useState, useEffect } from 'react';
import api from '../services/api';

function Admins() {
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    ppr_number: '',
    name: '',
    email: '',
    password: '',
    role: 'viewer'
  });

  useEffect(() => {
    loadAdmins();
  }, []);

  const loadAdmins = async () => {
    try {
      setLoading(true);
      const data = await api.getAdmins();
      setAdmins(data);
    } catch (error) {
      console.error('Erreur chargement admins:', error);
      alert('Erreur lors du chargement des administrateurs');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      if (editingId) {
        const updateData = { ...formData };
        if (!updateData.password) delete updateData.password;
        delete updateData.ppr_number;
        
        await api.updateAdmin(editingId, updateData);
        alert('Administrateur modifié avec succès');
      } else {
        await api.createAdmin(formData);
        alert('Administrateur créé avec succès');
      }
      
      setShowModal(false);
      resetForm();
      loadAdmins();
    } catch (error) {
      alert(error.message || 'Erreur lors de l\'opération');
    }
  };

  const handleEdit = (admin) => {
    setFormData({
      ppr_number: admin.ppr_number,
      name: admin.name,
      email: admin.email,
      password: '',
      role: admin.role
    });
    setEditingId(admin._id);
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer cet administrateur ?')) {
      try {
        await api.deleteAdmin(id);
        alert('Administrateur supprimé');
        loadAdmins();
      } catch (error) {
        alert(error.message || 'Erreur lors de la suppression');
      }
    }
  };

  const handleResetPassword = async (id, name) => {
    if (window.confirm(`Réinitialiser le mot de passe de ${name} ?`)) {
      try {
        const result = await api.resetAdminPassword(id);
        alert(`Nouveau mot de passe temporaire: ${result.temporary_password}`);
      } catch (error) {
        alert('Erreur lors de la réinitialisation');
      }
    }
  };

  const resetForm = () => {
    setFormData({
      ppr_number: '',
      name: '',
      email: '',
      password: '',
      role: 'viewer'
    });
    setEditingId(null);
  };

  if (loading) {
    return <div className="loading-spinner"></div>;
  }

  return (
    <div>
      <div className="table-container">
        <div className="table-header">
          <h3>Gestion des administrateurs</h3>
          <button className="btn-primary" onClick={() => setShowModal(true)}>
            + Nouvel administrateur
          </button>
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th>PPR</th>
              <th>Nom</th>
              <th>Email</th>
              <th>Rôle</th>
              <th>Dernière connexion</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {admins.map(admin => (
              <tr key={admin._id}>
                <td><strong>{admin.ppr_number}</strong></td>
                <td>{admin.name}</td>
                <td>{admin.email}</td>
                <td>
                  <span className={`badge ${admin.role === 'admin' ? 'active' : ''}`}>
                    {admin.role}
                  </span>
                </td>
                <td>
                  {admin.last_login ? 
                    new Date(admin.last_login).toLocaleDateString('fr-FR') : 
                    'Jamais'
                  }
                </td>
                <td>
                  <button 
                    className="btn-primary" 
                    style={{ padding: '4px 8px', fontSize: '12px', marginRight: '5px' }}
                    onClick={() => handleEdit(admin)}
                  >
                    Modifier
                  </button>
                  <button 
                    style={{ 
                      padding: '4px 8px', 
                      fontSize: '12px',
                      marginRight: '5px',
                      background: '#f59e0b',
                      color: 'white',
                      border: 'none',
                      borderRadius: '6px',
                      cursor: 'pointer'
                    }}
                    onClick={() => handleResetPassword(admin._id, admin.name)}
                  >
                    Reset MDP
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
                    onClick={() => handleDelete(admin._id)}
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
              <h3>{editingId ? 'Modifier' : 'Nouvel'} Administrateur</h3>
              <button className="modal-close" onClick={() => {
                setShowModal(false);
                resetForm();
              }}>×</button>
            </div>
            <form onSubmit={handleSubmit} style={{ padding: '20px' }}>
              <div className="form-group">
                <label className="form-label">Numéro PPR</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.ppr_number}
                  onChange={(e) => setFormData({...formData, ppr_number: e.target.value})}
                  maxLength="7"
                  pattern="\d{7}"
                  required
                  disabled={editingId}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Nom complet</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input
                  type="email"
                  className="form-input"
                  value={formData.email}
                  onChange={(e) => setFormData({...formData, email: e.target.value})}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">
                  Mot de passe {editingId && '(laisser vide pour ne pas changer)'}
                </label>
                <input
                  type="password"
                  className="form-input"
                  value={formData.password}
                  onChange={(e) => setFormData({...formData, password: e.target.value})}
                  required={!editingId}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Rôle</label>
                <select
                  className="form-input"
                  value={formData.role}
                  onChange={(e) => setFormData({...formData, role: e.target.value})}
                >
                  <option value="viewer">Viewer</option>
                  <option value="operator">Operator</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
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

export default Admins;