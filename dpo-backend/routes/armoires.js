// routes/armoires.js
const express = require('express');
const jwt = require('jsonwebtoken');
const Armoire = require('../models/Armoire');
const Emplacement = require('../models/Emplacement');
const Dossier = require('../models/Dossier');
const router = express.Router();

// Middleware d'authentification
const authMiddleware = async (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'Non autorisé' });

  try {
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || 'votre_cle_secrete_tres_securisee_2025'
    );
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ message: 'Token invalide' });
  }
};

// GET /api/armoires - Liste toutes les armoires
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { emplacement_id, disponible } = req.query;
    const filter = emplacement_id ? { emplacement_id } : {};

    const armoires = await Armoire.find(filter)
      .populate('emplacement_id')
      .sort({ 'emplacement_id.name': 1, letter: 1 });

    let result = armoires;
    if (disponible === 'true') {
      result = armoires.filter(a => a.current_count < a.max_capacity);
    }

    res.json(result);
  } catch (error) {
    console.error('Erreur récupération armoires:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// GET /api/armoires/stats - Statistiques des armoires
router.get('/stats', authMiddleware, async (req, res) => {
  try {
    const stats = await Armoire.aggregate([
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
          totalArmoires: { $sum: 1 },
          totalCapacity: { $sum: '$max_capacity' },
          totalUsed: { $sum: '$current_count' },
          armoires: {
            $push: {
              letter: '$letter',
              capacity: '$max_capacity',
              used: '$current_count',
              percentUsed: {
                $multiply: [
                  { $divide: ['$current_count', '$max_capacity'] },
                  100
                ]
              }
            }
          }
        }
      },
      {
        $project: {
          emplacement: '$_id',
          totalArmoires: 1,
          totalCapacity: 1,
          totalUsed: 1,
          percentUsed: {
            $multiply: [{ $divide: ['$totalUsed', '$totalCapacity'] }, 100]
          },
          armoires: 1
        }
      },
      { $sort: { emplacement: 1 } }
    ]);

    res.json(stats);
  } catch (error) {
    console.error('Erreur statistiques armoires:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// GET /api/armoires/:id - Récupérer une armoire spécifique
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const armoire = await Armoire.findById(req.params.id).populate('emplacement_id');
    if (!armoire) return res.status(404).json({ message: 'Armoire non trouvée' });

    const dossiers = await Dossier.find({ armoire_id: req.params.id }).sort({ ppr_number: -1 });

    res.json({ ...armoire.toObject(), dossiers });
  } catch (error) {
    console.error('Erreur récupération armoire:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// POST /api/armoires - Créer une nouvelle armoire
router.post('/', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin')
      return res.status(403).json({ message: 'Accès refusé - Admin uniquement' });

    const { emplacement_id, letter, max_capacity } = req.body;
    if (!emplacement_id || !letter || !max_capacity) {
      return res.status(400).json({ message: 'Emplacement, lettre et capacité requis' });
    }

    const emplacement = await Emplacement.findById(emplacement_id);
    if (!emplacement) return res.status(404).json({ message: 'Emplacement non trouvé' });

    const existing = await Armoire.findOne({ emplacement_id, letter });
    if (existing) {
      return res
        .status(400)
        .json({ message: `Armoire ${letter} existe déjà pour cet emplacement` });
    }

    const armoire = new Armoire({
      emplacement_id,
      letter,
      max_capacity: parseInt(max_capacity),
      current_count: 0
    });

    await armoire.save();
    const populated = await Armoire.findById(armoire._id).populate('emplacement_id');

    res.status(201).json(populated);
  } catch (error) {
    console.error('Erreur création armoire:', error);
    res.status(500).json({ message: 'Erreur serveur', error: error.message });
  }
});

// PUT /api/armoires/:id - Modifier une armoire
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin')
      return res.status(403).json({ message: 'Accès refusé - Admin uniquement' });

    const { max_capacity } = req.body;
    const armoire = await Armoire.findById(req.params.id);
    if (!armoire) return res.status(404).json({ message: 'Armoire non trouvée' });

    if (max_capacity && parseInt(max_capacity) < armoire.current_count) {
      return res.status(400).json({
        message: `La capacité ne peut être inférieure au nombre actuel de dossiers (${armoire.current_count})`
      });
    }

    if (max_capacity) armoire.max_capacity = parseInt(max_capacity);
    armoire.updated_at = new Date();

    await armoire.save();
    const populated = await Armoire.findById(armoire._id).populate('emplacement_id');

    res.json(populated);
  } catch (error) {
    console.error('Erreur modification armoire:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// DELETE /api/armoires/:id - Supprimer une armoire
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin')
      return res.status(403).json({ message: 'Accès refusé - Admin uniquement' });

    const armoire = await Armoire.findById(req.params.id);
    if (!armoire) return res.status(404).json({ message: 'Armoire non trouvée' });

    if (armoire.current_count > 0) {
      return res.status(400).json({
        message: "Impossible de supprimer : des dossiers sont présents dans l'armoire"
      });
    }

    await armoire.deleteOne();
    res.json({ message: 'Armoire supprimée avec succès' });
  } catch (error) {
    console.error('Erreur suppression armoire:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// POST /api/armoires/:id/reorganize - Réorganiser les dossiers
router.post('/:id/reorganize', authMiddleware, async (req, res) => {
  try {
    const armoire = await Armoire.findById(req.params.id);
    if (!armoire) return res.status(404).json({ message: 'Armoire non trouvée' });

    const dossiers = await Dossier.find({ armoire_id: req.params.id }).sort({ ppr_number: -1 });

    res.json({
      message: 'Réorganisation effectuée',
      dossiers_count: dossiers.length,
      ordre: dossiers.map(d => ({ ppr: d.ppr_number, nom: d.fonctionnaire_name }))
    });
  } catch (error) {
    console.error('Erreur réorganisation:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

module.exports = router;
