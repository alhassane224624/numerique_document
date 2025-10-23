// src/components/Scanner.js
import React, { useState, useEffect } from 'react';
import api from '../services/api';

function Scanner() {
  const [scanning, setScanning] = useState(false);
  const [scanStatus, setScanStatus] = useState('');
  const [scanResult, setScanResult] = useState(null);
  const [ws, setWs] = useState(null);
  const [dossiers, setDossiers] = useState([]);
  const [selectedDossier, setSelectedDossier] = useState('');
  const [scanSettings, setScanSettings] = useState({
    resolution: '300',
    format: 'PDF',
    color: 'color'
  });

  useEffect(() => {
    loadDossiers();
    connectWebSocket();
    
    return () => {
      if (ws) ws.close();
    };
  }, []);

  const loadDossiers = async () => {
    try {
      const data = await api.getDossiers();
      setDossiers(data);
    } catch (error) {
      console.error('Erreur chargement dossiers:', error);
    }
  };

  const connectWebSocket = () => {
    try {
      const websocket = new WebSocket('ws://localhost:8080');
      
      websocket.onopen = () => {
        console.log('Connecté au scanner bridge');
        setScanStatus('Scanner prêt');
      };
      
      websocket.onmessage = (event) => {
        const data = JSON.parse(event.data);
        console.log('Message reçu:', data);
        
        switch(data.type) {
          case 'connected':
            setScanStatus('✅ Connecté au scanner');
            break;
          case 'scanStarted':
            setScanStatus('📷 Numérisation en cours...');
            break;
          case 'scanComplete':
            setScanStatus('✅ Numérisation terminée!');
            setScanResult(data);
            if (data.ocrData && data.ocrData.ppr_number) {
              // Auto-sélectionner le dossier si PPR trouvé
              const dossier = dossiers.find(d => d.ppr_number === data.ocrData.ppr_number);
              if (dossier) {
                setSelectedDossier(dossier._id);
                setScanStatus(`✅ PPR ${data.ocrData.ppr_number} détecté automatiquement`);
              }
            }
            setScanning(false);
            break;
          case 'error':
            setScanStatus(`❌ Erreur: ${data.message}`);
            setScanning(false);
            break;
          default:
            setScanStatus(data.message || 'Statut inconnu');
        }
      };
      
      websocket.onerror = (error) => {
        console.error('Erreur WebSocket:', error);
        setScanStatus('❌ Erreur de connexion au scanner');
      };
      
      websocket.onclose = () => {
        setScanStatus('🔌 Déconnecté du scanner');
      };
      
      setWs(websocket);
    } catch (error) {
      console.error('Erreur connexion WebSocket:', error);
      setScanStatus('❌ Impossible de se connecter au scanner bridge');
    }
  };

  const startScan = () => {
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      alert('Scanner non connecté. Veuillez vérifier le Scanner Bridge.');
      return;
    }
    
    setScanning(true);
    setScanResult(null);
    
    ws.send(JSON.stringify({
      action: 'startScan',
      resolution: parseInt(scanSettings.resolution),
      format: scanSettings.format,
      color: scanSettings.color
    }));
  };

  const saveScanResult = async () => {
    if (!scanResult || !selectedDossier) {
      alert('Veuillez sélectionner un dossier');
      return;
    }
    
    try {
      await api.scanDocument({
        filename: scanResult.file.filename,
        filepath: scanResult.file.path,
        dossier_id: selectedDossier,
        pages_count: scanResult.file.pages,
        resolution: parseInt(scanSettings.resolution),
        scanner_id: 'Scanner Bridge'
      });
      
      alert('Document enregistré avec succès');
      setScanResult(null);
      setSelectedDossier('');
    } catch (error) {
      alert('Erreur lors de l\'enregistrement du document');
    }
  };

  return (
    <div className="search-container">
      <h3 style={{ marginBottom: '24px' }}>Interface de numérisation</h3>
      
      {/* Zone de prévisualisation */}
      <div style={{
        background: 'rgba(17, 24, 39, 0.8)',
        border: '2px dashed var(--border)',
        borderRadius: '12px',
        height: '300px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'column',
        marginBottom: '24px',
        position: 'relative'
      }}>
        {scanning ? (
          <div className="loading-spinner"></div>
        ) : scanResult ? (
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>✅</div>
            <div style={{ color: 'var(--success)' }}>Document scanné avec succès!</div>
            <div style={{ marginTop: '10px', color: 'var(--text-secondary)', fontSize: '14px' }}>
              Fichier: {scanResult.file?.filename}<br/>
              {scanResult.ocrData?.ppr_number && `PPR détecté: ${scanResult.ocrData.ppr_number}`}
            </div>
          </div>
        ) : (
          <>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>📷</div>
            <div style={{ color: 'var(--text-secondary)', textAlign: 'center' }}>
              Zone de prévisualisation<br/>
              <span style={{ fontSize: '14px' }}>Cliquez sur "Démarrer" pour commencer</span>
            </div>
          </>
        )}
      </div>

      {/* Statut */}
      <div style={{ 
        marginBottom: '20px', 
        padding: '10px', 
        background: 'rgba(17, 24, 39, 0.8)',
        borderRadius: '8px',
        textAlign: 'center'
      }}>
        {scanStatus}
      </div>

      {/* Paramètres de numérisation */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
        gap: '16px', 
        marginBottom: '24px' 
      }}>
        <div className="form-group">
          <label className="form-label">Scanner</label>
          <select className="form-input" disabled={scanning}>
            <option>Canon DR-C240</option>
            <option>HP ScanJet Pro 3500</option>
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Résolution</label>
          <select 
            className="form-input"
            value={scanSettings.resolution}
            onChange={(e) => setScanSettings({...scanSettings, resolution: e.target.value})}
            disabled={scanning}
          >
            <option value="150">150 DPI</option>
            <option value="300">300 DPI</option>
            <option value="600">600 DPI</option>
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Format</label>
          <select 
            className="form-input"
            value={scanSettings.format}
            onChange={(e) => setScanSettings({...scanSettings, format: e.target.value})}
            disabled={scanning}
          >
            <option value="PDF">PDF</option>
            <option value="JPG">JPG</option>
            <option value="PNG">PNG</option>
          </select>
        </div>
      </div>

      {/* Sélection du dossier si scan réussi */}
      {scanResult && (
        <div className="form-group" style={{ marginBottom: '24px' }}>
          <label className="form-label">Associer au dossier</label>
          <select 
            className="form-input"
            value={selectedDossier}
            onChange={(e) => setSelectedDossier(e.target.value)}
          >
            <option value="">Sélectionner un dossier</option>
            {dossiers.map(dossier => (
              <option key={dossier._id} value={dossier._id}>
                {dossier.ppr_number} - {dossier.fonctionnaire_name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Boutons d'action */}
      <div style={{ display: 'flex', gap: '16px', justifyContent: 'center' }}>
        {!scanResult ? (
          <button 
            className="btn-primary" 
            onClick={startScan}
            disabled={scanning}
          >
            {scanning ? '⏳ Numérisation...' : '▶️ Démarrer la numérisation'}
          </button>
        ) : (
          <>
            <button 
              className="btn-primary" 
              onClick={saveScanResult}
            >
              💾 Enregistrer le document
            </button>
            <button 
              className="btn-primary"
              style={{ background: 'linear-gradient(135deg, #6b7280 0%, #4b5563 100%)' }}
              onClick={() => {
                setScanResult(null);
                setSelectedDossier('');
              }}
            >
              ❌ Annuler
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default Scanner;