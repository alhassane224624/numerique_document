// routes/emplacements.js
const express = require('express');
const jwt = require('jsonwebtoken');
const Emplacement = require('../models/Emplacement');
const Armoire = require('../models/Armoire');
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

// GET /api/emplacements - Liste tous les emplacements
router.get('/', authMiddleware, async (req, res) => {
  try {
    const emplacements = await Emplacement.find().sort({ name: 1 });
    
    // Ajouter le compte d'armoires pour chaque emplacement
    const emplacementsWithCount = await Promise.all(
      emplacements.map(async (emp) => {
        const armoireCount = await Armoire.countDocuments({ 
          emplacement_id: emp._id 
        });
        return {
          ...emp.toObject(),
          armoire_count: armoireCount
        };
      })
    );
    
    res.json(emplacementsWithCount);
  } catch (error) {
    console.error('Erreur récupération emplacements:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// GET /api/emplacements/:id - Récupérer un emplacement spécifique
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const emplacement = await Emplacement.findById(req.params.id);
    if (!emplacement) {
      return res.status(404).json({ message: 'Emplacement non trouvé' });
    }
    
    // Récupérer les armoires de cet emplacement
    const armoires = await Armoire.find({ emplacement_id: req.params.id });
    
    res.json({
      ...emplacement.toObject(),
      armoires: armoires
    });
  } catch (error) {
    console.error('Erreur récupération emplacement:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// POST /api/emplacements - Créer un nouvel emplacement
router.post('/', authMiddleware, async (req, res) => {
  try {
    // Vérifier le rôle admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Accès refusé - Admin uniquement' });
    }
    
    const { name, description, capacity } = req.body;
    
    // Validation
    if (!name || !capacity) {
      return res.status(400).json({ message: 'Nom et capacité requis' });
    }
    
    // Vérifier l'unicité du nom
    const existing = await Emplacement.findOne({ name });
    if (existing) {
      return res.status(400).json({ message: 'Un emplacement avec ce nom existe déjà' });
    }
    
    const emplacement = new Emplacement({
      name,
      description: description || '',
      capacity: parseInt(capacity),
      is_active: true,
      created_at: new Date(),
      updated_at: new Date()
    });
    
    await emplacement.save();
    
    // Créer automatiquement 4 armoires (A, B, C, D) pour ce nouvel emplacement
    const letters = ['A', 'B', 'C', 'D'];
    for (const letter of letters) {
      const armoire = new Armoire({
        emplacement_id: emplacement._id,
        letter: letter,
        max_capacity: 100,
        current_count: 0,
        created_at: new Date(),
        updated_at: new Date()
      });
      await armoire.save();
    }
    
    res.status(201).json({
      message: 'Emplacement créé avec 4 armoires',
      emplacement
    });
  } catch (error) {
    console.error('Erreur création emplacement:', error);
    res.status(500).json({ message: 'Erreur serveur', error: error.message });
  }
});

// PUT /api/emplacements/:id - Modifier un emplacement
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Accès refusé - Admin uniquement' });
    }
    
    const { name, description, capacity, is_active } = req.body;
    
    const emplacement = await Emplacement.findById(req.params.id);
    if (!emplacement) {
      return res.status(404).json({ message: 'Emplacement non trouvé' });
    }
    
    // Mettre à jour les champs
    if (name) emplacement.name = name;
    if (description !== undefined) emplacement.description = description;
    if (capacity) emplacement.capacity = parseInt(capacity);
    if (is_active !== undefined) emplacement.is_active = is_active;
    emplacement.updated_at = new Date();
    
    await emplacement.save();
    res.json(emplacement);
  } catch (error) {
    console.error('Erreur modification emplacement:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// DELETE /api/emplacements/:id - Supprimer un emplacement
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Accès refusé - Admin uniquement' });
    }
    
    // Vérifier s'il y a des armoires avec des dossiers
    const armoires = await Armoire.find({ emplacement_id: req.params.id });
    const hasDocuments = armoires.some(a => a.current_count > 0);
    
    if (hasDocuments) {
      return res.status(400).json({ 
        message: 'Impossible de supprimer : des dossiers sont présents dans les armoires' 
      });
    }
    
    // Supprimer les armoires associées
    await Armoire.deleteMany({ emplacement_id: req.params.id });
    
    // Supprimer l'emplacement
    await Emplacement.findByIdAndDelete(req.params.id);
    
    res.json({ message: 'Emplacement et armoires supprimés avec succès' });
  } catch (error) {
    console.error('Erreur suppression emplacement:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

module.exports = router;