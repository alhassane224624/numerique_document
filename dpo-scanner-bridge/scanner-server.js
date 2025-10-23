// scanner-server.js - Version sans OCR pour le moment
const WebSocket = require('ws');
const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Configuration du stockage des fichiers numérisés
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadPath = path.join(__dirname, '..', 'scanned_files');
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: function (req, file, cb) {
    const uniqueName = `scan_${Date.now()}_${Math.random().toString(36).substr(2, 9)}.pdf`;
    cb(null, uniqueName);
  }
});

const upload = multer({ storage: storage });

// Serveur Express pour recevoir les fichiers
const app = express();
app.use(express.json());

// WebSocket Server
const wss = new WebSocket.Server({ port: 8080 });

console.log('📡 Scanner Bridge WebSocket démarré sur le port 8080');

// Simulation d'interface scanner (à remplacer par TWAIN/SANE réel)
class ScannerInterface {
  constructor() {
    this.isScanning = false;
  }

  async startScan(options) {
    this.isScanning = true;
    
    // Simulation de numérisation
    return new Promise((resolve) => {
      setTimeout(async () => {
        this.isScanning = false;
        
        // Créer un fichier PDF de test
        const testFile = {
          filename: `scan_${Date.now()}.pdf`,
          path: path.join(__dirname, '..', 'scanned_files', `scan_${Date.now()}.pdf`),
          size: 1024 * 250, // 250 KB
          pages: 5,
          resolution: options.resolution || 300
        };
        
        // Créer le répertoire s'il n'existe pas
        const dir = path.dirname(testFile.path);
        if (!fs.existsSync(dir)) {
          fs.mkdirSync(dir, { recursive: true });
        }
        
        // Créer un fichier de test avec du contenu simulé
        const testContent = `DIRECTION PROVINCIALE DE L'ORIENTAL - Document scanné`;
        fs.writeFileSync(testFile.path, testContent);
        
        // OCR simulé pour test
        testFile.ocrData = {
          success: true,
          ppr_number: '1234567',
          fonctionnaire_name: 'Test User',
          quality_score: 85
        };
        
        resolve(testFile);
      }, 3000); // Simule 3 secondes de numérisation
    });
  }

  async getAvailableScanners() {
    return [
      { id: 'scanner1', name: 'Canon DR-C240', type: 'TWAIN' },
      { id: 'scanner2', name: 'HP ScanJet Pro 3500', type: 'TWAIN' }
    ];
  }
}

const scanner = new ScannerInterface();

// Gestion des connexions WebSocket
wss.on('connection', (ws) => {
  console.log('✅ Client connecté au Scanner Bridge');

  ws.on('message', async (message) => {
    try {
      const data = JSON.parse(message);
      console.log('📥 Message reçu:', data);

      switch (data.action) {
        case 'getScanners':
          const scanners = await scanner.getAvailableScanners();
          ws.send(JSON.stringify({
            type: 'scannersList',
            scanners: scanners
          }));
          break;

        case 'startScan':
          if (scanner.isScanning) {
            ws.send(JSON.stringify({
              type: 'error',
              message: 'Une numérisation est déjà en cours'
            }));
            return;
          }

          ws.send(JSON.stringify({
            type: 'scanStarted',
            message: 'Numérisation démarrée...'
          }));

          try {
            const result = await scanner.startScan({
              resolution: data.resolution || 300,
              format: data.format || 'PDF',
              color: data.color || 'color'
            });

            // Envoyer le résultat avec les données OCR simulées
            ws.send(JSON.stringify({
              type: 'scanComplete',
              message: 'Numérisation terminée',
              file: {
                filename: result.filename,
                path: result.path,
                size: result.size,
                pages: result.pages,
                url: `http://localhost:8081/files/${result.filename}`
              },
              ocrData: result.ocrData || null
            }));
          } catch (error) {
            ws.send(JSON.stringify({
              type: 'error',
              message: 'Erreur lors de la numérisation: ' + error.message
            }));
          }
          break;

        case 'cancelScan':
          scanner.isScanning = false;
          ws.send(JSON.stringify({
            type: 'scanCancelled',
            message: 'Numérisation annulée'
          }));
          break;

        default:
          ws.send(JSON.stringify({
            type: 'error',
            message: 'Action non reconnue'
          }));
      }
    } catch (error) {
      console.error('❌ Erreur:', error);
      ws.send(JSON.stringify({
        type: 'error',
        message: error.message
      }));
    }
  });

  ws.on('close', () => {
    console.log('🔌 Client déconnecté');
  });

  // Envoyer un message de bienvenue
  ws.send(JSON.stringify({
    type: 'connected',
    message: 'Connecté au Scanner Bridge'
  }));
});

// Serveur HTTP pour servir les fichiers numérisés
app.use('/files', express.static(path.join(__dirname, '..', 'scanned_files')));

// Endpoint pour uploader directement
app.post('/upload', upload.single('document'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Aucun fichier fourni' });
  }
  
  res.json({
    success: true,
    file: {
      filename: req.file.filename,
      originalName: req.file.originalname,
      size: req.file.size,
      path: req.file.path
    },
    ocrData: {
      success: true,
      ppr_number: '1234567',
      fonctionnaire_name: 'Test User'
    }
  });
});

app.listen(8081, () => {
  console.log('📁 Serveur de fichiers démarré sur le port 8081');
});

// Gestion propre de l'arrêt
process.on('SIGINT', () => {
  console.log('\n🛑 Arrêt du Scanner Bridge...');
  wss.close();
  process.exit(0);
});