// setupData.js - Script pour initialiser les données de base
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Admin = require('./models/Admin');
const Emplacement = require('./models/Emplacement');
const Armoire = require('./models/Armoire');
const Dossier = require('./models/Dossier');

// Connexion à MongoDB
mongoose.connect('mongodb://127.0.0.1:27017/numerdocuments')
  .then(() => console.log('✅ Connecté à MongoDB'))
  .catch(err => {
    console.error('❌ Erreur de connexion MongoDB :', err);
    process.exit(1);
  });

const setupData = async () => {
  try {
    // 1. Créer un admin si aucun n'existe
    const adminCount = await Admin.countDocuments();
    if (adminCount === 0) {
      const hashedPassword = await bcrypt.hash('admin2025', 10);
      const admin = new Admin({
        ppr_number: '1234567',
        name: 'Administrateur Principal',
        email: 'admin@dpo.ma',
        password: hashedPassword,
        role: 'admin',
      });
      await admin.save();
      console.log('✅ Admin créé : PPR=1234567, Mot de passe=admin2025');
    }

    // 2. Créer des emplacements si aucun n'existe
    const emplacementCount = await Emplacement.countDocuments();
    if (emplacementCount === 0) {
      const emplacements = [
        {
          name: 'Emplacement 1',
          description: 'Premier étage - Aile Nord',
          capacity: 400,
          is_active: true
        },
        {
          name: 'Emplacement 2',
          description: 'Premier étage - Aile Sud',
          capacity: 400,
          is_active: true
        },
        {
          name: 'Emplacement 3',
          description: 'Deuxième étage - Aile Est',
          capacity: 400,
          is_active: true
        }
      ];
      
      for (const empData of emplacements) {
        const emp = new Emplacement(empData);
        await emp.save();
        console.log(`✅ Emplacement créé : ${emp.name}`);
        
        // 3. Créer 4 armoires (A, B, C, D) pour chaque emplacement
        for (const letter of ['A', 'B', 'C', 'D']) {
          const armoire = new Armoire({
            emplacement_id: emp._id,
            letter: letter,
            max_capacity: 100,
            current_count: 0
          });
          await armoire.save();
          console.log(`  ✅ Armoire ${letter} créée pour ${emp.name}`);
        }
      }
    }

    // 4. Créer quelques dossiers de test
    const dossierCount = await Dossier.countDocuments();
    if (dossierCount === 0) {
      // Récupérer la première armoire disponible
      const armoire = await Armoire.findOne({ current_count: { $lt: 100 } });
      
      if (armoire) {
        const testDossiers = [
          { ppr_number: '2345678', fonctionnaire_name: 'Ahmed Benali' },
          { ppr_number: '3456789', fonctionnaire_name: 'Fatima Alaoui' },
          { ppr_number: '4567890', fonctionnaire_name: 'Mohamed Tahiri' },
          { ppr_number: '5678901', fonctionnaire_name: 'Khadija El Fassi' },
          { ppr_number: '6789012', fonctionnaire_name: 'Youssef Amrani' }
        ];
        
        for (const dossierData of testDossiers) {
          const dossier = new Dossier({
            ...dossierData,
            armoire_id: armoire._id,
            total_documents: Math.floor(Math.random() * 10) + 1
          });
          await dossier.save();
          console.log(`✅ Dossier test créé : ${dossier.fonctionnaire_name} (PPR: ${dossier.ppr_number})`);
        }
        
        // Mettre à jour le compteur de l'armoire
        armoire.current_count = testDossiers.length;
        await armoire.save();
      }
    }

    console.log('\n🎉 Initialisation terminée avec succès!');
    console.log('\n📋 Informations de connexion:');
    console.log('   URL Backend: http://localhost:8000');
    console.log('   URL Frontend: http://localhost:3000');
    console.log('   PPR Admin: 1234567');
    console.log('   Mot de passe: admin2025');
    
  } catch (err) {
    console.error('❌ Erreur lors de l\'initialisation :', err);
  } finally {
    await mongoose.connection.close();
    console.log('\n✅ Connexion MongoDB fermée');
  }
};

setupData();