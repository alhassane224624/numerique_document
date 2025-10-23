// src/App.js
import React, { useState, useEffect } from 'react';
import './App.css';

// Import des composants
import Login from './components/Login';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Dashboard from './components/Dashboard';
import Scanner from './components/Scanner';
import Dossiers from './components/Dossiers';
import Documents from './components/Documents';
import Emplacements from './components/Emplacements';
import Armoires from './components/Armoires';
import Admins from './components/Admins';
import Search from './components/Search';
import TestDocument from './components/TestDocument';

import api from './services/api';

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentSection, setCurrentSection] = useState('overview');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [user, setUser] = useState(null);

  // Vérifier si l'utilisateur est déjà connecté au chargement
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      // Vérifier la validité du token
      api.getCurrentUser()
        .then(userData => {
          setUser(userData);
          setIsLoggedIn(true);
        })
        .catch(() => {
          localStorage.removeItem('token');
        });
    }
  }, []);

  const handleLogin = (userData) => {
    setUser(userData);
    setIsLoggedIn(true);
  };

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch (error) {
      console.error('Erreur logout:', error);
    } finally {
      localStorage.removeItem('token');
      setUser(null);
      setIsLoggedIn(false);
      setCurrentSection('overview');
    }
  };

  const handleSectionChange = (section) => {
    setCurrentSection(section);
    setIsSidebarOpen(false);
  };

  const handleNewScan = () => {
    setCurrentSection('scanner');
  };

  const renderContent = () => {
    switch(currentSection) {
      case 'overview':
        return <Dashboard />;
      case 'scanner':
        return <Scanner />;
      case 'dossiers':
        return <Dossiers />;
      case 'documents':
        return <Documents />;
      case 'emplacements':
        return <Emplacements />;
      case 'armoires':
        return <Armoires />;
      case 'admins':
        return user?.role === 'admin' ? <Admins /> : <Dashboard />;
      case 'search':
        return <Search />;
      case 'test':
        return <TestDocument />;
      default:
        return <Dashboard />;
    }
  };

  // Si pas connecté, afficher le login
  if (!isLoggedIn) {
    return (
      <div className="page active">
        <Login onLogin={handleLogin} />
      </div>
    );
  }

  // Interface principale
  return (
    <div className="page active">
      <div className="dashboard-container">
        {/* Bouton menu mobile */}
        <button 
          className="mobile-menu-btn" 
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
        >
          ☰
        </button>
        
        {/* Sidebar */}
        <Sidebar
          currentSection={currentSection}
          onSectionChange={handleSectionChange}
          isOpen={isSidebarOpen}
          user={user}
          onLogout={handleLogout}
        />
        
        {/* Contenu principal */}
        <main className="main-content">
          <Header 
            title={currentSection}
            user={user}
            onNewScan={handleNewScan}
          />
          
          <section className="content-section">
            {renderContent()}
          </section>
          
          {/* Bouton de test temporaire - à retirer après les tests */}
          {process.env.NODE_ENV === 'development' && (
            <div style={{
              position: 'fixed',
              bottom: '20px',
              right: '20px',
              zIndex: 1000
            }}>
              <button
                onClick={() => setCurrentSection('test')}
                style={{
                  padding: '10px 20px',
                  background: currentSection === 'test' ? '#ef4444' : '#f59e0b',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: 'bold',
                  boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
                }}
              >
                🧪 {currentSection === 'test' ? 'Fermer Tests' : 'Ouvrir Tests'}
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;