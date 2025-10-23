// index.js
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config();

const app = express();

// 🟢 Configuration CORS
app.use(cors({
  origin: [
    'http://localhost:3000',
    'http://127.0.0.1:3000'
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// 🟢 Middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 🟢 Servir les fichiers uploadés statiquement (accessible depuis /api/uploads et /uploads)
app.use('/api/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// 🟢 Connexion MongoDB
mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/numerdocuments')
  .then(() => {
    console.log('✅ MongoDB connecté');
  })
  .catch(err => {
    console.error('❌ Erreur MongoDB:', err);
    process.exit(1);
  });

// 🟢 Import des routes
const uploadRoutes = require('./routes/upload');
const authRoutes = require('./routes/auth');
const documentRoutes = require('./routes/documents');
const dossierRoutes = require('./routes/dossiers');
const dashboardRoutes = require('./routes/dashboard');
const emplacementsRoutes = require('./routes/emplacements');
const armoiresRoutes = require('./routes/armoires');
const adminsRoutes = require('./routes/admins');

// 🟢 Routes API
app.use('/api/auth', authRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/dossiers', dossierRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/emplacements', emplacementsRoutes);
app.use('/api/armoires', armoiresRoutes);
app.use('/api/admins', adminsRoutes);

// 🟢 Route de test
app.get('/api', (req, res) => {
  res.json({
    message: 'API en ligne',
    version: '1.0.0',
    status: 'OK'
  });
});

// 🟢 Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    mongodb: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
  });
});

// 🟠 Gestion des erreurs 404
app.use((req, res) => {
  res.status(404).json({
    message: 'Route non trouvée',
    path: req.path
  });
});

// 🔴 Gestion des erreurs globales
app.use((err, req, res, next) => {
  console.error('❌ Erreur:', err.message);
  res.status(err.status || 500).json({
    message: err.message || 'Erreur serveur'
  });
});

// 🟢 Démarrage du serveur
const PORT = process.env.PORT || 8000;
app.listen(PORT, () => {
  console.log(`✅ Serveur démarré sur le port ${PORT}`);
  console.log(`🔗 http://localhost:${PORT}`);
  console.log(`📋 API: http://localhost:${PORT}/api`);
  console.log(`🏥 Health: http://localhost:${PORT}/api/health`);
});
