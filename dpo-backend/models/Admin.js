// models/Admin.js
const mongoose = require('mongoose');

const adminSchema = new mongoose.Schema({
  ppr_number: { 
    type: String, 
    required: true, 
    unique: true, 
    match: /^\d{7}$/ 
  },
  name: { 
    type: String, 
    required: true 
  },
  email: { 
    type: String, 
    required: true, 
    unique: true 
  },
  password: { 
    type: String, 
    required: true 
  },
  role: { 
    type: String, 
    enum: ['admin', 'operator', 'viewer'], 
    default: 'viewer' 
  },
  last_login: { 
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

module.exports = mongoose.model('Admin', adminSchema);