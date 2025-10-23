// models/ActivityLog.js
const mongoose = require('mongoose');

const activityLogSchema = new mongoose.Schema({
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin',
    required: true
  },
  action: {
    type: String,
    required: true,
    enum: ['login', 'logout', 'scan', 'upload', 'delete', 'update', 'view', 'download', 'search']
  },
  resource_type: {
    type: String,
    enum: ['document', 'dossier', 'scanner', 'user', 'system']
  },
  resource_id: mongoose.Schema.Types.ObjectId,
  details: {
    ip_address: String,
    user_agent: String,
    method: String,
    endpoint: String,
    status_code: Number,
    duration_ms: Number,
    error_message: String
  },
  metadata: mongoose.Schema.Types.Mixed,
  created_at: {
    type: Date,
    default: Date.now
  }
});

// Index pour recherche rapide
activityLogSchema.index({ user_id: 1, created_at: -1 });
activityLogSchema.index({ action: 1, created_at: -1 });
activityLogSchema.index({ resource_type: 1, resource_id: 1 });

module.exports = mongoose.model('ActivityLog', activityLogSchema);