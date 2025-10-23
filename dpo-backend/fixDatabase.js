// fixDatabase.js
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

mongoose.connect('mongodb://127.0.0.1:27017/numerdocuments')
  .then(async () => {
    console.log('✅ Connecté à MongoDB');
    
    // Définir les schémas localement pour éviter les problèmes d'import
    const AdminSchema = new mongoose.Schema({
      ppr_number: String,
      name: String,
      email: String,
      password: String,
      role: String,
      created_at: Date,
      updated_at: Date
    });

    const EmplacementSchema = new mongoose.Schema({
      name: String,
      description: String,
      capacity: Number,
      is_active: Boolean,
      created_at: Date,
      updated_at: Date
    });

    const ArmoireSchema = new mongoose.Schema({
      emplacement_id: mongoose.Schema.Types.ObjectId,
      letter: String,
      max_capacity: Number,
      current_count: Number,
      created_at: Date,
      updated_at: Date
    });

    const DossierSchema = new mongoose.Schema({
      armoire_id: mongoose.Schema.Types.ObjectId,
      ppr_number: String,
      fonctionnaire_name: String,
      total_documents: Number,
      created_at: Date,
      updated_at: Date
    });

    // Créer ou récupérer les modèles
    const Admin = mongoose.models.Admin || mongoose.model('Admin', AdminSchema);
    const Emplacement = mongoose.models.Emplacement || mongoose.model('Emplacement', EmplacementSchema);
    const Armoire = mongoose.models.Armoire || mongoose.model('Armoire', ArmoireSchema);
    const Dossier = mongoose.models.Dossier || mongoose.model('Dossier', DossierSchema);

    console.log('📊 Nettoyage de la base de données...');
    
    // 1. Créer l'admin
    const adminExists = await Admin.findOne({ ppr_number: '1234567' });
    if (!adminExists) {
      const hashedPassword = await bcrypt.hash('admin2025', 10);
      await Admin.create({
        ppr_number: '1234567',
        name: 'Admin Principal',
        email: 'admin@dpo.ma',
        password: hashedPassword,
        role: 'admin',
        created_at: new Date(),
        updated_at: new Date()
      });
      console.log('✅ Admin créé');
    } else {
      console.log('ℹ️ Admin existe déjà');
    }

    // 2. Créer des emplacements
    const emplacementCount = await Emplacement.countDocuments();
    if (emplacementCount === 0) {
      const emp1 = await Emplacement.create({
        name: 'Emplacement 1',
        description: 'Premier étage - Aile Nord',
        capacity: 400,
        is_active: true,
        created_at: new Date(),
        updated_at: new Date()
      });
      
      const emp2 = await Emplacement.create({
        name: 'Emplacement 2',
        description: 'Premier étage - Aile Sud',
        capacity: 400,
        is_active: true,
        created_at: new Date(),
        updated_at: new Date()
      });
      
      console.log('✅ Emplacements créés');

      // 3. Créer des armoires
      for (const emp of [emp1, emp2]) {
        for (const letter of ['A', 'B', 'C', 'D']) {
          await Armoire.create({
            emplacement_id: emp._id,
            letter: letter,
            max_capacity: 100,
            current_count: 0,
            created_at: new Date(),
            updated_at: new Date()
          });
        }
      }
      console.log('✅ Armoires créées');

      // 4. Créer quelques dossiers de test
      const firstArmoire = await Armoire.findOne();
      if (firstArmoire) {
        await Dossier.create({
          armoire_id: firstArmoire._id,
          ppr_number: '2345678',
          fonctionnaire_name: 'Ahmed Benali',
          total_documents: 0,
          created_at: new Date(),
          updated_at: new Date()
        });
        
        await Dossier.create({
          armoire_id: firstArmoire._id,
          ppr_number: '3456789',
          fonctionnaire_name: 'Fatima Alaoui',
          total_documents: 0,
          created_at: new Date(),
          updated_at: new Date()
        });
        
        // Mettre à jour le compteur de l'armoire
        firstArmoire.current_count = 2;
        await firstArmoire.save();
        
        console.log('✅ Dossiers de test créés');
      }
    } else {
      console.log('ℹ️ Les données existent déjà');
    }

    // Vérifier les données
    console.log('\n📊 Résumé de la base de données:');
    console.log(`   Admins: ${await Admin.countDocuments()}`);
    console.log(`   Emplacements: ${await Emplacement.countDocuments()}`);
    console.log(`   Armoires: ${await Armoire.countDocuments()}`);
    console.log(`   Dossiers: ${await Dossier.countDocuments()}`);
    
    console.log('\n✅ Base de données prête!');
    console.log('\n📋 Connexion:');
    console.log('   PPR: 1234567');
    console.log('   Mot de passe: admin2025');
    
    process.exit(0);
  })
  .catch(err => {
    console.error('❌ Erreur:', err);
    process.exit(1);
  });