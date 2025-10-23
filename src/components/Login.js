// components/Login.js
import React, { useState } from 'react';
import api from '../services/api';

function Login({ onLogin }) {
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      const data = await api.login(
        e.target.pprNumber.value,
        e.target.password.value
      );
      
      localStorage.setItem('token', data.token);
      onLogin(data.user);
    } catch (error) {
      alert(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="logo">DPO</div>
        <h1 style={{ textAlign: 'center', marginBottom: '8px' }}>
          Système de Gestion Documentaire
        </h1>
        <p style={{ textAlign: 'center', color: 'var(--text-secondary)', marginBottom: '32px' }}>
          Direction Provinciale de l'Oriental
        </p>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Numéro PPR</label>
            <input
              type="text"
              className="form-input"
              id="pprNumber"
              placeholder="Entrez votre numéro PPR"
              maxLength="7"
              required
              disabled={loading}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Mot de passe</label>
            <input
              type="password"
              className="form-input"
              id="password"
              placeholder="Entrez votre mot de passe"
              required
              disabled={loading}
            />
          </div>
          <button type="submit" className="btn" disabled={loading}>
            {loading ? 'Connexion...' : 'Se connecter →'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default Login;