// routes/admins.js
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');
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

// Middleware admin uniquement
const adminOnly = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Accès refusé - Admin uniquement' });
  }
  next();
};

// GET /api/admins - Liste tous les administrateurs
router.get('/', authMiddleware, adminOnly, async (req, res) => {
  try {
    const admins = await Admin.find()
      .select('-password')
      .sort({ created_at: -1 });
    
    res.json(admins);
  } catch (error) {
    console.error('Erreur récupération admins:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// GET /api/admins/activity - Logs d'activité
router.get('/activity', authMiddleware, adminOnly, async (req, res) => {
  try {
    const { user_id, action, limit = 50 } = req.query;
    let filter = {};
    
    if (user_id) filter.user_id = user_id;
    if (action) filter.action = action;
    
    const activities = await ActivityLog.find(filter)
      .populate('user_id', 'name ppr_number')
      .sort({ created_at: -1 })
      .limit(parseInt(limit));
    
    res.json(activities);
  } catch (error) {
    console.error('Erreur récupération activités:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// GET /api/admins/:id - Récupérer un admin spécifique
router.get('/:id', authMiddleware, adminOnly, async (req, res) => {
  try {
    const admin = await Admin.findById(req.params.id).select('-password');
    
    if (!admin) {
      return res.status(404).json({ message: 'Administrateur non trouvé' });
    }
    
    // Récupérer les dernières activités de cet admin
    const recentActivity = await ActivityLog.find({ user_id: req.params.id })
      .sort({ created_at: -1 })
      .limit(10);
    
    res.json({
      ...admin.toObject(),
      recent_activity: recentActivity
    });
  } catch (error) {
    console.error('Erreur récupération admin:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// POST /api/admins - Créer un nouvel administrateur
router.post('/', authMiddleware, adminOnly, async (req, res) => {
  try {
    const { ppr_number, name, email, password, role } = req.body;
    
    // Validation
    if (!ppr_number || !name || !email || !password) {
      return res.status(400).json({ 
        message: 'Tous les champs sont requis' 
      });
    }
    
    // Vérifier le format PPR
    if (!/^\d{7}$/.test(ppr_number)) {
      return res.status(400).json({ 
        message: 'Le numéro PPR doit contenir exactement 7 chiffres' 
      });
    }
    
    // Vérifier l'unicité du PPR et email
    const existingPpr = await Admin.findOne({ ppr_number });
    if (existingPpr) {
      return res.status(400).json({ 
        message: 'Un administrateur avec ce PPR existe déjà' 
      });
    }
    
    const existingEmail = await Admin.findOne({ email });
    if (existingEmail) {
      return res.status(400).json({ 
        message: 'Un administrateur avec cet email existe déjà' 
      });
    }
    
    // Hasher le mot de passe
    const hashedPassword = await bcrypt.hash(password, 10);
    
    const admin = new Admin({
      ppr_number,
      name,
      email,
      password: hashedPassword,
      role: role || 'viewer',
      created_at: new Date(),
      updated_at: new Date()
    });
    
    await admin.save();
    
    // Log l'activité
    await new ActivityLog({
      user_id: req.user.id,
      action: 'create',
      resource_type: 'user',
      resource_id: admin._id,
      metadata: { 
        new_admin: { 
          name: admin.name, 
          role: admin.role 
        } 
      }
    }).save();
    
    // Retourner sans le mot de passe
    const adminResponse = admin.toObject();
    delete adminResponse.password;
    
    res.status(201).json(adminResponse);
  } catch (error) {
    console.error('Erreur création admin:', error);
    res.status(500).json({ message: 'Erreur serveur', error: error.message });
  }
});

// PUT /api/admins/:id - Modifier un administrateur
router.put('/:id', authMiddleware, adminOnly, async (req, res) => {
  try {
    const { name, email, role, password, is_active } = req.body;
    
    const admin = await Admin.findById(req.params.id);
    if (!admin) {
      return res.status(404).json({ message: 'Administrateur non trouvé' });
    }
    
    // Ne pas permettre de se modifier soi-même certains champs
    if (req.user.id === req.params.id && role && role !== admin.role) {
      return res.status(400).json({ 
        message: 'Vous ne pouvez pas modifier votre propre rôle' 
      });
    }
    
    // Mettre à jour les champs
    if (name) admin.name = name;
    if (email) {
      const existingEmail = await Admin.findOne({ 
        email, 
        _id: { $ne: req.params.id } 
      });
      if (existingEmail) {
        return res.status(400).json({ 
          message: 'Cet email est déjà utilisé' 
        });
      }
      admin.email = email;
    }
    if (role) admin.role = role;
    if (is_active !== undefined) admin.is_active = is_active;
    if (password) {
      admin.password = await bcrypt.hash(password, 10);
    }
    
    admin.updated_at = new Date();
    await admin.save();
    
    // Log l'activité
    await new ActivityLog({
      user_id: req.user.id,
      action: 'update',
      resource_type: 'user',
      resource_id: admin._id,
      metadata: { 
        modified_fields: Object.keys(req.body) 
      }
    }).save();
    
    const adminResponse = admin.toObject();
    delete adminResponse.password;
    
    res.json(adminResponse);
  } catch (error) {
    console.error('Erreur modification admin:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// DELETE /api/admins/:id - Supprimer un administrateur
router.delete('/:id', authMiddleware, adminOnly, async (req, res) => {
  try {
    // Ne pas permettre de se supprimer soi-même
    if (req.user.id === req.params.id) {
      return res.status(400).json({ 
        message: 'Vous ne pouvez pas supprimer votre propre compte' 
      });
    }
    
    const admin = await Admin.findById(req.params.id);
    if (!admin) {
      return res.status(404).json({ message: 'Administrateur non trouvé' });
    }
    
    // Garder au moins un admin
    const adminCount = await Admin.countDocuments({ role: 'admin' });
    if (adminCount === 1 && admin.role === 'admin') {
      return res.status(400).json({ 
        message: 'Impossible de supprimer le dernier administrateur' 
      });
    }
    
    await admin.deleteOne();
    
    // Log l'activité
    await new ActivityLog({
      user_id: req.user.id,
      action: 'delete',
      resource_type: 'user',
      resource_id: req.params.id,
      metadata: { 
        deleted_admin: { 
          name: admin.name, 
          ppr_number: admin.ppr_number 
        } 
      }
    }).save();
    
    res.json({ message: 'Administrateur supprimé avec succès' });
  } catch (error) {
    console.error('Erreur suppression admin:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// POST /api/admins/:id/reset-password - Réinitialiser le mot de passe
router.post('/:id/reset-password', authMiddleware, adminOnly, async (req, res) => {
  try {
    const admin = await Admin.findById(req.params.id);
    if (!admin) {
      return res.status(404).json({ message: 'Administrateur non trouvé' });
    }
    
    // Générer un mot de passe temporaire
    const tempPassword = Math.random().toString(36).slice(-8) + 'Aa1!';
    admin.password = await bcrypt.hash(tempPassword, 10);
    admin.updated_at = new Date();
    await admin.save();
    
    // Log l'activité
    await new ActivityLog({
      user_id: req.user.id,
      action: 'update',
      resource_type: 'user',
      resource_id: admin._id,
      metadata: { action: 'password_reset' }
    }).save();
    
    res.json({ 
      message: 'Mot de passe réinitialisé', 
      temporary_password: tempPassword 
    });
  } catch (error) {
    console.error('Erreur réinitialisation mot de passe:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

module.exports = router;