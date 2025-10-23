// components/Dashboard.js
import React, { useEffect, useState } from 'react';
import api from '../services/api';

function Dashboard() {
  const [stats, setStats] = useState({
    totalDossiers: 0,
    totalDocuments: 0,
    todayScans: 0,
    activeArmoires: 0
  });
  const [recentDocuments, setRecentDocuments] = useState([]);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const data = await api.getDashboardStats();
      if (data.stats) {
        setStats(data.stats);
      }
      if (data.recentDocuments) {
        setRecentDocuments(data.recentDocuments);
      }
    } catch (error) {
      console.error('Erreur chargement dashboard:', error);
    }
  };

  return (
    <div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-header">
            <div>
              <div className="stat-value">{stats.totalDossiers}</div>
              <div className="stat-label">Total Dossiers</div>
            </div>
            <div className="stat-icon blue">📁</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-header">
            <div>
              <div className="stat-value">{stats.totalDocuments}</div>
              <div className="stat-label">Documents numérisés</div>
            </div>
            <div className="stat-icon green">📄</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-header">
            <div>
              <div className="stat-value">{stats.todayScans}</div>
              <div className="stat-label">Numérisations aujourd'hui</div>
            </div>
            <div className="stat-icon yellow">📷</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-header">
            <div>
              <div className="stat-value">{stats.activeArmoires}</div>
              <div className="stat-label">Armoires actives</div>
            </div>
            <div className="stat-icon purple">📦</div>
          </div>
        </div>
      </div>
      
      <div className="table-container">
        <div className="table-header">
          <h3>Documents récents</h3>
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th>PPR</th>
              <th>Nom</th>
              <th>Fichier</th>
              <th>Date</th>
              <th>Taille</th>
            </tr>
          </thead>
          <tbody>
            {recentDocuments.slice(0, 5).map(doc => (
              <tr key={doc._id}>
                <td><strong>{doc.dossier_id?.ppr_number || 'N/A'}</strong></td>
                <td>{doc.dossier_id?.fonctionnaire_name || 'N/A'}</td>
                <td>{doc.original_filename}</td>
                <td>{new Date(doc.upload_date).toLocaleDateString('fr-FR')}</td>
                <td>{Math.round(doc.file_size / 1024)} KB</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default Dashboard;