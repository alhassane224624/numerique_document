const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin'); // Correction du chemin
const router = express.Router();

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { ppr_number, password } = req.body;
  
  try {
    // Vérifier les champs requis
    if (!ppr_number || !password) {
      return res.status(400).json({ message: 'PPR et mot de passe requis' });
    }

    const admin = await Admin.findOne({ ppr_number });
    if (!admin) {
      return res.status(400).json({ message: 'Numéro PPR ou mot de passe incorrect' });
    }

    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Numéro PPR ou mot de passe incorrect' });
    }

    // Mettre à jour la dernière connexion
    admin.last_login = new Date();
    await admin.save();

    // Créer le token JWT
    const token = jwt.sign(
      { id: admin._id, role: admin.role }, 
      process.env.JWT_SECRET || 'votre_cle_secrete_tres_securisee_2025', 
      { expiresIn: '24h' }
    );

    res.json({ 
      token, 
      user: { 
        id: admin._id,
        ppr_number: admin.ppr_number, 
        name: admin.name, 
        email: admin.email,
        role: admin.role 
      } 
    });
  } catch (error) {
    console.error('Erreur login:', error);
    res.status(500).json({ message: 'Erreur serveur', error: error.message });
  }
});

// GET /api/auth/user
router.get('/user', async (req, res) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) {
    return res.status(401).json({ message: 'Non autorisé' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'votre_cle_secrete_tres_securisee_2025');
    const admin = await Admin.findById(decoded.id).select('-password');
    if (!admin) {
      return res.status(404).json({ message: 'Utilisateur non trouvé' });
    }
    res.json(admin);
  } catch (error) {
    res.status(401).json({ message: 'Token invalide' });
  }
});

// POST /api/auth/logout
router.post('/logout', (req, res) => {
  res.json({ message: 'Déconnexion réussie' });
});

module.exports = router;