// models/ScanSession.js
const mongoose = require('mongoose');

const scanSessionSchema = new mongoose.Schema({
  admin_id: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Admin', 
    required: true 
  },
  scanner_id: { 
    type: String, 
    required: true 
  },
  start_time: { 
    type: Date, 
    default: Date.now 
  },
  end_time: { 
    type: Date 
  },
  documents_scanned: { 
    type: Number, 
    default: 0 
  },
  status: { 
    type: String, 
    enum: ['active', 'completed', 'error', 'cancelled'], 
    default: 'active' 
  },
  error_message: String,
  created_at: { 
    type: Date, 
    default: Date.now 
  },
  updated_at: { 
    type: Date, 
    default: Date.now 
  }
});

module.exports = mongoose.model('ScanSession', scanSessionSchema);