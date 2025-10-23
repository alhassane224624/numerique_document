const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Connexion à MongoDB
mongoose.connect('mongodb://127.0.0.1:27017/numerdocuments')
  .then(async () => {
    console.log('✅ Connecté à MongoDB');
    
    // Créer le schéma Admin directement ici
    const adminSchema = new mongoose.Schema({
      ppr_number: String,
      name: String,
      email: String,
      password: String,
      role: String,
      created_at: { type: Date, default: Date.now },
      updated_at: { type: Date, default: Date.now }
    });
    
    const Admin = mongoose.model('Admin', adminSchema);
    
    // Hasher le mot de passe
    const hashedPassword = await bcrypt.hash('admin2025', 10);
    
    // Créer l'admin
    const admin = new Admin({
      ppr_number: '1234567',
      name: 'Admin Principal',
      email: 'admin@dpo.ma',
      password: hashedPassword,
      role: 'admin'
    });
    
    await admin.save();
    console.log('✅ Admin créé avec succès!');
    console.log('   PPR: 1234567');
    console.log('   Mot de passe: admin2025');
    
    process.exit(0);
  })
  .catch(err => {
    console.error('❌ Erreur:', err);
    process.exit(1);
  });