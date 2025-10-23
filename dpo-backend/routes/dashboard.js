// routes/dashboard.js - Routes pour dashboard et statistiques
const express = require('express');
const jwt = require('jsonwebtoken');
const Dossier = require('../models/Dossier');
const Document = require('../models/Document');
const Armoire = require('../models/Armoire');
const Emplacement = require('../models/Emplacement');
const ScanSession = require('../models/ScanSession');
const ActivityLog = require('../models/ActivityLog');
const router = express.Router();

// Middleware d'authentification
const authMiddleware = async (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) {
    return res.status(401).json({ message: 'Non autorisé' });
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'votre_cle_secrete_tres_securisee_2025');
    req.user = decoded;
    next();
  } catch (error) {
    res.status(401).json({ message: 'Token invalide' });
  }
};

// GET /api/dashboard/overview - Vue d'ensemble
router.get('/overview', authMiddleware, async (req, res) => {
  try {
    // Statistiques générales
    const [
      totalDossiers,
      totalDocuments,
      totalEmplacements,
      totalArmoires,
      todayScans,
      activeScans
    ] = await Promise.all([
      Dossier.countDocuments(),
      Document.countDocuments(),
      Emplacement.countDocuments({ is_active: true }),
      Armoire.countDocuments(),
      Document.countDocuments({
        scan_date: {
          $gte: new Date().setHours(0, 0, 0, 0),
          $lte: new Date().setHours(23, 59, 59, 999)
        }
      }),
      ScanSession.countDocuments({ status: 'active' })
    ]);

    // Documents récents
    const recentDocuments = await Document.find()
      .populate('dossier_id')
      .populate('processed_by', 'name ppr_number')
      .sort({ created_at: -1 })
      .limit(5);

    // Activité récente
    const recentActivity = await ActivityLog.find()
      .populate('user_id', 'name')
      .sort({ created_at: -1 })
      .limit(10);

    res.json({
      stats: {
        totalDossiers,
        totalDocuments,
        totalEmplacements,
        totalArmoires,
        todayScans,
        activeScans
      },
      recentDocuments,
      recentActivity
    });
  } catch (error) {
    console.error('Erreur dashboard overview:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// GET /api/dashboard/statistics/time-series - Évolution temporelle
router.get('/statistics/time-series', authMiddleware, async (req, res) => {
  try {
    const { period = '7d' } = req.query;
    
    // Calculer la date de début selon la période
    let startDate = new Date();
    switch (period) {
      case '24h':
        startDate.setDate(startDate.getDate() - 1);
        break;
      case '7d':
        startDate.setDate(startDate.getDate() - 7);
        break;
      case '30d':
        startDate.setDate(startDate.getDate() - 30);
        break;
      case '90d':
        startDate.setDate(startDate.getDate() - 90);
        break;
      default:
        startDate.setDate(startDate.getDate() - 7);
    }

    // Agrégation par jour
    const scansByDay = await Document.aggregate([
      {
        $match: {
          scan_date: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$scan_date" }
          },
          count: { $sum: 1 },
          totalSize: { $sum: "$file_size" },
          avgQuality: { $avg: "$quality_score" }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    res.json({
      period,
      startDate,
      data: scansByDay
    });
  } catch (error) {
    console.error('Erreur statistiques time-series:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// GET /api/dashboard/statistics/distribution - Distribution des documents
router.get('/statistics/distribution', authMiddleware, async (req, res) => {
  try {
    // Distribution par emplacement
    const distributionByEmplacement = await Armoire.aggregate([
      {
        $lookup: {
          from: 'emplacements',
          localField: 'emplacement_id',
          foreignField: '_id',
          as: 'emplacement'
        }
      },
      { $unwind: '$emplacement' },
      {
        $group: {
          _id: '$emplacement.name',
          totalDossiers: { $sum: '$current_count' },
          capacity: { $sum: '$max_capacity' },
          armoires: { $push: { letter: '$letter', count: '$current_count' } }
        }
      }
    ]);

    // Distribution par type de fichier
    const distributionByType = await Document.aggregate([
      {
        $group: {
          _id: '$mime_type',
          count: { $sum: 1 },
          totalSize: { $sum: '$file_size' }
        }
      },
      { $sort: { count: -1 } }
    ]);

    // Taux d'occupation des armoires
    const occupancyRate = await Armoire.aggregate([
      {
        $project: {
          letter: 1,
          occupancyRate: {
            $multiply: [
              { $divide: ['$current_count', '$max_capacity'] },
              100
            ]
          },
          current_count: 1,
          max_capacity: 1
        }
      }
    ]);

    res.json({
      byEmplacement: distributionByEmplacement,
      byFileType: distributionByType,
      armoireOccupancy: occupancyRate
    });
  } catch (error) {
    console.error('Erreur statistiques distribution:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// GET /api/dashboard/statistics/performance - Métriques de performance
router.get('/statistics/performance', authMiddleware, async (req, res) => {
  try {
    // Performance de numérisation
    const scanPerformance = await ScanSession.aggregate([
      {
        $match: {
          status: 'completed',
          end_time: { $exists: true }
        }
      },
      {
        $project: {
          duration: {
            $subtract: ['$end_time', '$start_time']
          },
          documents_scanned: 1,
          scanner_id: 1
        }
      },
      {
        $group: {
          _id: '$scanner_id',
          avgDuration: { $avg: '$duration' },
          totalDocuments: { $sum: '$documents_scanned' },
          sessions: { $sum: 1 }
        }
      }
    ]);

    // Qualité moyenne OCR
    const ocrQuality = await Document.aggregate([
      {
        $match: {
          quality_score: { $exists: true }
        }
      },
      {
        $group: {
          _id: null,
          avgQuality: { $avg: '$quality_score' },
          minQuality: { $min: '$quality_score' },
          maxQuality: { $max: '$quality_score' },
          total: { $sum: 1 }
        }
      }
    ]);

    // Temps de traitement moyen
    const processingTime = await ActivityLog.aggregate([
      {
        $match: {
          action: 'scan',
          'details.duration_ms': { $exists: true }
        }
      },
      {
        $group: {
          _id: null,
          avgProcessingTime: { $avg: '$details.duration_ms' },
          minTime: { $min: '$details.duration_ms' },
          maxTime: { $max: '$details.duration_ms' }
        }
      }
    ]);

    res.json({
      scanPerformance,
      ocrQuality: ocrQuality[0] || {},
      processingTime: processingTime[0] || {}
    });
  } catch (error) {
    console.error('Erreur statistiques performance:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// GET /api/dashboard/reports/generate - Générer un rapport
router.get('/reports/generate', authMiddleware, async (req, res) => {
  try {
    const { type = 'daily', format = 'json' } = req.query;
    
    // Collecter les données pour le rapport
    const reportData = {
      generatedAt: new Date(),
      type,
      period: type,
      statistics: await generateReportData(type)
    };

    // Retourner selon le format demandé
    if (format === 'json') {
      res.json(reportData);
    } else if (format === 'csv') {
      // Convertir en CSV
      const csv = convertToCSV(reportData.statistics);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=rapport-${type}-${Date.now()}.csv`);
      res.send(csv);
    }
  } catch (error) {
    console.error('Erreur génération rapport:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// Fonction helper pour générer les données du rapport
async function generateReportData(type) {
  let dateFilter = {};
  const now = new Date();
  
  switch (type) {
    case 'daily':
      dateFilter = {
        $gte: new Date(now.setHours(0, 0, 0, 0)),
        $lte: new Date(now.setHours(23, 59, 59, 999))
      };
      break;
    case 'weekly':
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      dateFilter = { $gte: weekAgo };
      break;
    case 'monthly':
      const monthAgo = new Date();
      monthAgo.setMonth(monthAgo.getMonth() - 1);
      dateFilter = { $gte: monthAgo };
      break;
  }

  const [documents, dossiers, sessions] = await Promise.all([
    Document.find({ created_at: dateFilter }).countDocuments(),
    Dossier.find({ created_at: dateFilter }).countDocuments(),
    ScanSession.find({ created_at: dateFilter }).countDocuments()
  ]);

  return {
    documentsScanned: documents,
    dossiersCreated: dossiers,
    scanSessions: sessions,
    dateFilter
  };
}

// Fonction helper pour convertir en CSV
function convertToCSV(data) {
  const headers = Object.keys(data);
  const values = Object.values(data);
  
  return headers.join(',') + '\n' + values.join(',');
}

module.exports = router;