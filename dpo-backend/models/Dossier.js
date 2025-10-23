const mongoose = require('mongoose');

const dossierSchema = new mongoose.Schema({
  armoire_id: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Armoire', 
    required: true 
  },
  ppr_number: { 
    type: String, 
    required: true, 
    unique: true, 
    match: /^\d{7}$/ 
  },
  fonctionnaire_name: { 
    type: String, 
    required: true 
  },
  total_documents: { 
    type: Number, 
    default: 0 
  },
  last_document_date: { 
    type: Date 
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

module.exports = mongoose.model('Dossier', dossierSchema);