const mongoose = require('mongoose');

const armoireSchema = new mongoose.Schema({
  emplacement_id: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Emplacement', 
    required: true 
  },
  letter: { 
    type: String, 
    enum: ['A', 'B', 'C', 'D'], 
    required: true 
  },
  max_capacity: { 
    type: Number, 
    required: true 
  },
  current_count: { 
    type: Number, 
    default: 0 
  },
  created_at: { 
    type: Date, 
    default: Date.now 
  },
  updated_at: { 
    type: Date, 
    default: Date.now 
  }
});

module.exports = mongoose.model('Armoire', armoireSchema);