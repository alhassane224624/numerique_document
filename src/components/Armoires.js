import React, { useState, useEffect } from 'react';
import api from '../services/api';

function Armoires() {
  const [armoiresStats, setArmoiresStats] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadArmoiresStats();
  }, []);

  const loadArmoiresStats = async () => {
    try {
      setLoading(true);
      const data = await api.getArmoiresStats();
      setArmoiresStats(data);
    } catch (error) {
      console.error('Erreur:', error);
      setArmoiresStats([]);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="loading-spinner"></div>;

  if (armoiresStats.length === 0) {
    return (
      <div className="stats-grid">
        <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '40px' }}>
          Aucune donnée disponible. Créez d'abord des emplacements.
        </div>
      </div>
    );
  }

  return (
    <div className="stats-grid">
      {armoiresStats.map(stat => (
        <div key={stat.emplacement} className="stat-card">
          <h4>{stat.emplacement}</h4>
          <div style={{ marginBottom: '10px', fontSize: '14px' }}>
            Total: {stat.totalUsed}/{stat.totalCapacity} ({Math.round(stat.percentUsed)}%)
          </div>
          {stat.armoires.map(arm => (
            <div key={arm.letter} style={{ marginBottom: '10px' }}>
              <div>Armoire {arm.letter}: {arm.used}/{arm.capacity}</div>
              <div style={{ 
                width: '100%', 
                height: '8px', 
                background: '#374151', 
                borderRadius: '4px',
                marginTop: '4px'
              }}>
                <div style={{ 
                  width: `${arm.percentUsed}%`,
                  height: '100%',
                  background: arm.percentUsed > 80 ? '#ef4444' : '#10b981',
                  borderRadius: '4px'
                }}></div>
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export default Armoires;