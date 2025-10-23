const express = require('express');
const jwt = require('jsonwebtoken'); // Import manquant
const Dossier = require('../models/Dossier');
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

// GET /api/dossiers
router.get('/', authMiddleware, async (req, res) => {
  try {
    const dossiers = await Dossier.find()
      .populate({
        path: 'armoire_id',
        populate: {
          path: 'emplacement_id',
          model: 'Emplacement'
        }
      })
      .sort({ created_at: -1 });
    res.json(dossiers);
  } catch (error) {
    console.error('Erreur récupération dossiers:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// GET /api/dossiers/:id
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const dossier = await Dossier.findById(req.params.id)
      .populate({
        path: 'armoire_id',
        populate: {
          path: 'emplacement_id',
          model: 'Emplacement'
        }
      });
      
    if (!dossier) {
      return res.status(404).json({ message: 'Dossier non trouvé' });
    }
    res.json(dossier);
  } catch (error) {
    console.error('Erreur récupération dossier:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// POST /api/dossiers
router.post('/', authMiddleware, async (req, res) => {
  const { ppr_number, fonctionnaire_name, armoire_id } = req.body;
  
  try {
    // Validation des champs requis
    if (!ppr_number || !fonctionnaire_name || !armoire_id) {
      return res.status(400).json({ message: 'Tous les champs sont requis' });
    }
    
    // Vérifier si le PPR existe déjà
    const existingDossier = await Dossier.findOne({ ppr_number });
    if (existingDossier) {
      return res.status(400).json({ message: 'Un dossier avec ce numéro PPR existe déjà' });
    }
    
    // Vérifier la capacité de l'armoire
    const armoire = await Armoire.findById(armoire_id);
    if (!armoire) {
      return res.status(404).json({ message: 'Armoire non trouvée' });
    }
    
    if (armoire.current_count >= armoire.max_capacity) {
      return res.status(400).json({ message: 'L\'armoire est pleine' });
    }

    // Créer le nouveau dossier
    const dossier = new Dossier({
      armoire_id,
      ppr_number,
      fonctionnaire_name,
      total_documents: 0,
      created_at: new Date(),
      updated_at: new Date()
    });
    
    const savedDossier = await dossier.save();

    // Incrémenter le compteur de l'armoire
    armoire.current_count += 1;
    armoire.updated_at = new Date();
    await armoire.save();

    // Retourner le dossier avec les informations peuplées
    const populatedDossier = await Dossier.findById(savedDossier._id)
      .populate({
        path: 'armoire_id',
        populate: {
          path: 'emplacement_id',
          model: 'Emplacement'
        }
      });

    res.status(201).json(populatedDossier);
  } catch (error) {
    console.error('Erreur création dossier:', error);
    res.status(500).json({ message: 'Erreur serveur', error: error.message });
  }
});

// PUT /api/dossiers/:id
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const { fonctionnaire_name, armoire_id } = req.body;
    
    const dossier = await Dossier.findById(req.params.id);
    if (!dossier) {
      return res.status(404).json({ message: 'Dossier non trouvé' });
    }
    
    // Si changement d'armoire
    if (armoire_id && armoire_id !== dossier.armoire_id.toString()) {
      // Vérifier la nouvelle armoire
      const newArmoire = await Armoire.findById(armoire_id);
      if (!newArmoire) {
        return res.status(404).json({ message: 'Nouvelle armoire non trouvée' });
      }
      
      if (newArmoire.current_count >= newArmoire.max_capacity) {
        return res.status(400).json({ message: 'La nouvelle armoire est pleine' });
      }
      
      // Décrémenter l'ancienne armoire
      await Armoire.findByIdAndUpdate(
        dossier.armoire_id,
        { $inc: { current_count: -1 }, updated_at: new Date() }
      );
      
      // Incrémenter la nouvelle armoire
      await Armoire.findByIdAndUpdate(
        armoire_id,
        { $inc: { current_count: 1 }, updated_at: new Date() }
      );
      
      dossier.armoire_id = armoire_id;
    }
    
    if (fonctionnaire_name) {
      dossier.fonctionnaire_name = fonctionnaire_name;
    }
    
    dossier.updated_at = new Date();
    await dossier.save();
    
    const updatedDossier = await Dossier.findById(dossier._id)
      .populate({
        path: 'armoire_id',
        populate: {
          path: 'emplacement_id',
          model: 'Emplacement'
        }
      });
    
    res.json(updatedDossier);
  } catch (error) {
    console.error('Erreur mise à jour dossier:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// DELETE /api/dossiers/:id
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const dossier = await Dossier.findById(req.params.id);
    if (!dossier) {
      return res.status(404).json({ message: 'Dossier non trouvé' });
    }
    
    // Décrémenter le compteur de l'armoire
    await Armoire.findByIdAndUpdate(
      dossier.armoire_id,
      { $inc: { current_count: -1 }, updated_at: new Date() }
    );
    
    await dossier.deleteOne();
    res.json({ message: 'Dossier supprimé avec succès' });
  } catch (error) {
    console.error('Erreur suppression dossier:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

module.exports = router;