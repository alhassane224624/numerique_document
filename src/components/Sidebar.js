// components/Sidebar.js
import React from 'react';

function Sidebar({ currentSection, onSectionChange, isOpen, user, onLogout }) {
  const menuItems = [
    { id: 'overview', label: 'Tableau de bord', icon: '📊' },
    { id: 'scanner', label: 'Numérisation', icon: '📷' },
    { id: 'dossiers', label: 'Dossiers', icon: '📁' },
    { id: 'documents', label: 'Documents', icon: '📄' },
    { id: 'emplacements', label: 'Emplacements', icon: '🏢' },
    { id: 'armoires', label: 'Armoires', icon: '🗄️' },
    { id: 'search', label: 'Recherche', icon: '🔍' },
  ];

  if (user?.role === 'admin') {
    menuItems.splice(6, 0, { id: 'admins', label: 'Administrateurs', icon: '👥' });
  }

  return (
    <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
      <div className="sidebar-header">
        <div className="sidebar-logo">DPO</div>
        <div>
          <div style={{ fontWeight: 600 }}>Gestion Documentaire</div>
          <div style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>
            {user?.role === 'admin' ? 'Admin Panel' : 'Utilisateur'}
          </div>
        </div>
      </div>
      <nav>
        <ul className="nav-menu">
          {menuItems.map(item => (
            <li key={item.id} className="nav-item">
              <a 
                className={`nav-link ${currentSection === item.id ? 'active' : ''}`}
                onClick={() => onSectionChange(item.id)}
              >
                <span className="nav-icon">{item.icon}</span>
                <span>{item.label}</span>
              </a>
            </li>
          ))}
          <li className="nav-item" style={{ marginTop: '40px' }}>
            <a className="nav-link" onClick={onLogout}>
              <span className="nav-icon">🚪</span>
              <span>Déconnexion</span>
            </a>
          </li>
        </ul>
      </nav>
    </aside>
  );
}

export default Sidebar;