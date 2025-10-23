// models/ScannerConfig.js
const mongoose = require('mongoose');

const scannerConfigSchema = new mongoose.Schema({
  scanner_name: { 
    type: String, 
    required: true 
  },
  scanner_type: { 
    type: String, 
    required: true 
  },
  resolution: { 
    type: Number, 
    default: 300 
  },
  color_mode: { 
    type: String, 
    enum: ['color', 'grayscale', 'blackwhite'], 
    default: 'color' 
  },
  paper_size: { 
    type: String, 
    default: 'A4' 
  },
  is_active: { 
    type: Boolean, 
    default: true 
  },
  last_used: Date,
  capabilities: {
    min_resolution: Number,
    max_resolution: Number,
    supported_formats: [String],
    duplex: Boolean,
    adf: Boolean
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

module.exports = mongoose.model('ScannerConfig', scannerConfigSchema);