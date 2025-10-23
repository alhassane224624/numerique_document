const express = require('express');
const jwt = require('jsonwebtoken');
const Document = require('../models/Document');
const Dossier = require('../models/Dossier');
const ActivityLog = require('../models/ActivityLog');
const router = express.Router();

// Middleware pour vérifier le token JWT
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

// GET /api/documents - Récupérer tous les documents
router.get('/', authMiddleware, async (req, res) => {
  try {
    const documents = await Document.find()
      .populate('dossier_id')
      .populate('processed_by', 'name ppr_number')
      .sort({ created_at: -1 });
    
    res.json(documents);
  } catch (error) {
    console.error('Erreur récupération documents:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// ⚠️ IMPORTANT: Cette route DOIT être AVANT /:id pour éviter que "search" soit intercepté comme un ID
// GET /api/documents/search - Rechercher des documents par PPR
router.get('/search', authMiddleware, async (req, res) => {
  const { ppr } = req.query;
  
  if (!ppr) {
    return res.status(400).json({ message: 'Numéro PPR requis' });
  }
  
  try {
    // Valider le format PPR (7 chiffres)
    if (!/^\d{1,7}$/.test(ppr)) {
      return res.status(400).json({ message: 'Format PPR invalide' });
    }

    // Rechercher les dossiers correspondant au PPR
    const dossiers = await Dossier.find({ 
      ppr_number: { $regex: ppr, $options: 'i' } 
    });
    
    if (dossiers.length === 0) {
      return res.json([]);
    }
    
    // Rechercher les documents liés aux dossiers trouvés
    const documents = await Document.find({ 
      dossier_id: { $in: dossiers.map(d => d._id) } 
    })
    .populate('dossier_id')
    .populate('processed_by', 'name ppr_number')
    .sort({ created_at: -1 });

    // Logger la recherche
    await new ActivityLog({
      user_id: req.user.id,
      action: 'search',
      resource_type: 'document',
      details: {
        search_query: ppr,
        results_count: documents.length
      }
    }).save();
    
    res.json(documents);
  } catch (error) {
    console.error('Erreur recherche documents:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// GET /api/documents/:id - Récupérer un document spécifique
// Cette route vient APRÈS /search pour ne pas intercepter les autres routes
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const document = await Document.findById(req.params.id)
      .populate('dossier_id')
      .populate('processed_by', 'name ppr_number');
      
    if (!document) {
      return res.status(404).json({ message: 'Document non trouvé' });
    }

    // Logger la visualisation
    await new ActivityLog({
      user_id: req.user.id,
      action: 'view',
      resource_type: 'document',
      resource_id: document._id,
      details: {
        filename: document.original_filename
      }
    }).save().catch(err => console.error('Erreur log:', err));

    res.json(document);
  } catch (error) {
    console.error('Erreur récupération document:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// POST /api/documents - Créer un nouveau document
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { dossier_id, original_filename, file_path, file_size, mime_type } = req.body;

    // Validation des champs requis
    if (!dossier_id || !original_filename || !file_path || !file_size) {
      return res.status(400).json({ 
        message: 'Tous les champs requis: dossier_id, original_filename, file_path, file_size' 
      });
    }

    // Vérifier que le dossier existe
    const dossier = await Dossier.findById(dossier_id);
    if (!dossier) {
      return res.status(404).json({ message: 'Dossier non trouvé' });
    }

    const newDocument = new Document({
      dossier_id,
      original_filename,
      file_path,
      file_size,
      mime_type: mime_type || 'application/octet-stream',
      processed_by: req.user.id,
      upload_date: new Date(),
      created_at: new Date(),
      updated_at: new Date()
    });
    
    const savedDocument = await newDocument.save();
    
    // Mettre à jour le compteur de documents dans le dossier
    await Dossier.findByIdAndUpdate(
      dossier_id,
      { 
        $inc: { total_documents: 1 },
        last_document_date: new Date(),
        updated_at: new Date()
      }
    );

    // Logger l'action
    await new ActivityLog({
      user_id: req.user.id,
      action: 'upload',
      resource_type: 'document',
      resource_id: savedDocument._id,
      details: {
        filename: savedDocument.original_filename,
        file_size: savedDocument.file_size,
        mime_type: savedDocument.mime_type,
        dossier_id: dossier_id
      }
    }).save().catch(err => console.error('Erreur log:', err));
    
    // Peupler avant de retourner
    await savedDocument.populate('dossier_id');
    await savedDocument.populate('processed_by', 'name ppr_number');

    res.status(201).json({
      message: 'Document créé avec succès',
      document: savedDocument
    });
  } catch (error) {
    console.error('Erreur création document:', error);
    res.status(500).json({ message: 'Erreur serveur', error: error.message });
  }
});

// PUT /api/documents/:id - Modifier un document
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const { original_filename, description } = req.body;

    const document = await Document.findById(req.params.id);
    if (!document) {
      return res.status(404).json({ message: 'Document non trouvé' });
    }

    // Mettre à jour les champs modifiables
    if (original_filename) {
      document.original_filename = original_filename;
    }
    
    if (description !== undefined) {
      document.description = description;
    }

    document.updated_at = new Date();
    await document.save();

    // Logger la modification
    await new ActivityLog({
      user_id: req.user.id,
      action: 'update',
      resource_type: 'document',
      resource_id: document._id,
      details: {
        modified_fields: Object.keys(req.body)
      }
    }).save().catch(err => console.error('Erreur log:', err));

    await document.populate('dossier_id');
    await document.populate('processed_by', 'name ppr_number');

    res.json({
      message: 'Document modifié avec succès',
      document
    });
  } catch (error) {
    console.error('Erreur modification document:', error);
    res.status(500).json({ message: 'Erreur serveur', error: error.message });
  }
});

// DELETE /api/documents/:id - Supprimer un document
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const document = await Document.findById(req.params.id);
    if (!document) {
      return res.status(404).json({ message: 'Document non trouvé' });
    }
    
    const dossier_id = document.dossier_id;
    const filename = document.original_filename;

    // Décrémenter le compteur du dossier
    await Dossier.findByIdAndUpdate(
      dossier_id,
      { 
        $inc: { total_documents: -1 },
        updated_at: new Date()
      }
    );

    // Logger l'action
    await new ActivityLog({
      user_id: req.user.id,
      action: 'delete',
      resource_type: 'document',
      resource_id: document._id,
      details: {
        filename: document.original_filename,
        file_size: document.file_size
      }
    }).save().catch(err => console.error('Erreur log:', err));

    // Supprimer le document
    await document.deleteOne();

    res.json({ 
      message: 'Document supprimé avec succès',
      document_id: req.params.id,
      filename: filename
    });
  } catch (error) {
    console.error('Erreur suppression document:', error);
    res.status(500).json({ message: 'Erreur serveur', error: error.message });
  }
});

// GET /api/documents/stats - Statistiques des documents
router.get('/stats', authMiddleware, async (req, res) => {
  try {
    const stats = await Document.aggregate([
      {
        $group: {
          _id: null,
          totalDocuments: { $sum: 1 },
          totalSize: { $sum: '$file_size' },
          avgSize: { $avg: '$file_size' }
        }
      }
    ]);

    const byType = await Document.aggregate([
      {
        $group: {
          _id: '$mime_type',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ]);

    const byDay = await Document.aggregate([
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$upload_date' }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: -1 } },
      { $limit: 30 }
    ]);

    res.json({
      general: stats[0] || { totalDocuments: 0, totalSize: 0, avgSize: 0 },
      byType: byType,
      byDay: byDay
    });
  } catch (error) {
    console.error('Erreur statistiques:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

module.exports = router;