// src/components/Header.js
import React from 'react';

function Header({ title, user, onNewScan }) {
  const getTitleText = () => {
    switch(title) {
      case 'overview': return 'Tableau de bord';
      case 'scanner': return 'Interface de numérisation';
      case 'dossiers': return 'Gestion des dossiers';
      case 'documents': return 'Documents';
      case 'emplacements': return 'Gestion des emplacements';
      case 'armoires': return 'Gestion des armoires';
      case 'admins': return 'Gestion des administrateurs';
      case 'search': return 'Recherche de documents';
      default: return 'Système de Gestion Documentaire';
    }
  };

  return (
    <header className="header">
      <h2 className="header-title">{getTitleText()}</h2>
      <div className="header-actions">
        <span style={{ marginRight: '20px', color: 'var(--text-secondary)' }}>
          👤 {user?.name} ({user?.ppr_number})
        </span>
        <button className="btn-primary" onClick={onNewScan}>
          📷 Nouvelle numérisation
        </button>
      </div>
    </header>
  );
}

export default Header;