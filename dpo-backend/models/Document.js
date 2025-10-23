const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema({
  dossier_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Dossier', required: true },
  original_filename: { type: String, required: true },
  stored_filename: { type: String, required: true },
  file_path: { type: String, required: true },
  file_size: { type: Number, required: true },
  mime_type: { type: String, required: true },
  resolution: { type: Number },
  pages_count: { type: Number },
  scan_date: { type: Date },
  upload_date: { type: Date, default: Date.now },
  ocr_text: { type: String },
  quality_score: { type: Number },
  scanner_id: { type: String },
  processed_by: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
  created_at: { type: Date, default: Date.now },
  updated_at: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Document', documentSchema);