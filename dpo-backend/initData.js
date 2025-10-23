// initData.js
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

mongoose.connect('mongodb://127.0.0.1:27017/numerdocuments')
  .then(async () => {
    console.log('Connecté à MongoDB');
    
    // Créer les collections directement
    const db = mongoose.connection.db;
    
    // Créer des emplacements
    const emplacements = await db.collection('emplacements').insertMany([
      {
        name: 'Emplacement 1',
        description: 'Premier étage - Aile Nord',
        capacity: 400,
        is_active: true,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        name: 'Emplacement 2',
        description: 'Premier étage - Aile Sud',
        capacity: 400,
        is_active: true,
        created_at: new Date(),
        updated_at: new Date()
      }
    ]);
    
    console.log('Emplacements créés');
    
    // Créer des armoires pour le premier emplacement
    const emp1Id = emplacements.insertedIds[0];
    await db.collection('armoires').insertMany([
      {
        emplacement_id: emp1Id,
        letter: 'A',
        max_capacity: 100,
        current_count: 0,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        emplacement_id: emp1Id,
        letter: 'B',
        max_capacity: 100,
        current_count: 0,
        created_at: new Date(),
        updated_at: new Date()
      }
    ]);
    
    console.log('Armoires créées');
    
    // Vérifier si l'admin existe
    const adminExists = await db.collection('admins').findOne({ ppr_number: '1234567' });
    if (!adminExists) {
      const hashedPassword = await bcrypt.hash('admin2025', 10);
      await db.collection('admins').insertOne({
        ppr_number: '1234567',
        name: 'Admin Principal',
        email: 'admin@dpo.ma',
        password: hashedPassword,
        role: 'admin',
        created_at: new Date(),
        updated_at: new Date()
      });
      console.log('Admin créé');
    }
    
    console.log('Initialisation terminée');
    process.exit(0);
  })
  .catch(err => {
    console.error('Erreur:', err);
    process.exit(1);
  });