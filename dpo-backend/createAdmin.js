const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Admin = require('./models/Admin');

// Connexion à MongoDB (base = numerdocuments)
mongoose.connect('mongodb://127.0.0.1:27017/numerdocuments')
  .then(() => console.log('✅ Connecté à MongoDB'))
  .catch(err => console.error('❌ Erreur de connexion MongoDB :', err));

const createAdmin = async () => {
  try {
    const hashedPassword = await bcrypt.hash('admin2025', 10);

    const admin = new Admin({
      ppr_number: '3456789',
      name: 'Admin Test12',
      email: 'admin@test12.com',
      password: hashedPassword,
      role: 'admin',
    });

    await admin.save();
    console.log('🎉 Admin créé avec succès');
  } catch (err) {
    console.error('❌ Erreur lors de la création de l’admin :', err);
  } finally {
    mongoose.connection.close();
  }
};

createAdmin();
