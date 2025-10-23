// routes/upload.js
const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
const jwt = require('jsonwebtoken');
const Document = require('../models/Document');
const Dossier = require('../models/Dossier');
const router = express.Router();

// Configuration de Multer pour l'upload
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../uploads');
    try {
      await fs.access(uploadDir);
    } catch {
      await fs.mkdir(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const sanitizedFilename = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
    cb(null, uniqueSuffix + '-' + sanitizedFilename);
  }
});

const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB max
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'application/pdf',
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/gif',
      'image/bmp',
      'image/webp',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'text/plain',
      'application/rtf'
    ];
    
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`Type de fichier non supporté: ${file.mimetype}`), false);
    }
  }
});

// Middleware pour vérifier le token JWT
const authMiddleware = async (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1] || req.query.token;
  if (!token) {
    return res.status(401).json({ message: 'Non autorisé - Token manquant' });
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'votre_cle_secrete_tres_securisee_2025');
    req.user = decoded;
    next();
  } catch (error) {
    res.status(401).json({ message: 'Token invalide', error: error.message });
  }
};

// POST /api/upload/document - Upload d'un document
router.post('/document', authMiddleware, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Aucun fichier fourni' });
    }

    const { dossier_id, description } = req.body;

    if (!dossier_id) {
      await fs.unlink(req.file.path).catch(console.error);
      return res.status(400).json({ message: 'ID du dossier requis' });
    }

    const dossier = await Dossier.findById(dossier_id);
    if (!dossier) {
      await fs.unlink(req.file.path).catch(console.error);
      return res.status(404).json({ message: 'Dossier non trouvé' });
    }

    const newDocument = new Document({
      dossier_id: dossier_id,
      original_filename: req.file.originalname,
      stored_filename: req.file.filename,
      file_path: req.file.path,
      file_size: req.file.size,
      mime_type: req.file.mimetype,
      description: description || '',
      upload_date: new Date(),
      processed_by: req.user.id
    });

    await newDocument.save();

    await Dossier.findByIdAndUpdate(
      dossier_id,
      { 
        $inc: { total_documents: 1 },
        last_document_date: new Date()
      }
    );

    await newDocument.populate('dossier_id');
    await newDocument.populate('processed_by', 'name ppr_number');

    res.status(201).json({
      message: 'Document uploadé avec succès',
      document: newDocument
    });

  } catch (error) {
    console.error('Erreur upload document:', error);
    if (req.file) {
      await fs.unlink(req.file.path).catch(console.error);
    }
    res.status(500).json({ 
      message: 'Erreur lors de l\'upload', 
      error: error.message 
    });
  }
});

// GET /api/upload/download/:id - Télécharger un document
router.get('/download/:id', authMiddleware, async (req, res) => {
  try {
    const document = await Document.findById(req.params.id);
    
    if (!document) {
      return res.status(404).json({ message: 'Document non trouvé' });
    }

    try {
      await fs.access(document.file_path);
    } catch {
      return res.status(404).json({ message: 'Fichier non trouvé sur le serveur' });
    }

    console.log(`Téléchargement du document ${document.original_filename} par l'utilisateur ${req.user.id}`);

    res.setHeader('Content-Type', document.mime_type);
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(document.original_filename)}"`);
    res.setHeader('Content-Length', document.file_size);
    res.setHeader('Cache-Control', 'no-cache');

    const fileStream = require('fs').createReadStream(document.file_path);
    
    fileStream.on('error', (error) => {
      console.error('Erreur lecture fichier:', error);
      if (!res.headersSent) {
        res.status(500).json({ message: 'Erreur lors de la lecture du fichier' });
      }
    });

    fileStream.pipe(res);

  } catch (error) {
    console.error('Erreur téléchargement document:', error);
    res.status(500).json({ 
      message: 'Erreur lors du téléchargement', 
      error: error.message 
    });
  }
});

// GET /api/upload/preview/:id - Prévisualiser un document (CORRIGÉ)
router.get('/preview/:id', authMiddleware, async (req, res) => {
  try {
    const document = await Document.findById(req.params.id)
      .populate('dossier_id')
      .populate('processed_by', 'name ppr_number');
    
    if (!document) {
      return res.status(404).json({ message: 'Document non trouvé' });
    }

    try {
      await fs.access(document.file_path);
    } catch {
      return res.status(404).json({ message: 'Fichier non trouvé sur le serveur' });
    }

    console.log(`Prévisualisation du document ${document.original_filename} par l'utilisateur ${req.user.id}`);

    const mimeType = document.mime_type.toLowerCase();
    
    // Lire le fichier directement
    const fileContent = await fs.readFile(document.file_path);
    
    // Définir les headers pour la prévisualisation
    res.setHeader('Content-Type', document.mime_type);
    res.setHeader('Content-Length', document.file_size);
    res.setHeader('Accept-Ranges', 'bytes');
    
    // Pour les PDFs et images, afficher inline
    if (mimeType.includes('pdf') || mimeType.includes('image')) {
      res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(document.original_filename)}"`);
    } else {
      res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(document.original_filename)}"`);
    }
    
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, max-age=3600');

    res.send(fileContent);

  } catch (error) {
    console.error('Erreur prévisualisation document:', error);
    res.status(500).json({ 
      message: 'Erreur lors de la prévisualisation', 
      error: error.message 
    });
  }
});

// GET /api/upload/print/:id - Préparer un document pour l'impression
router.get('/print/:id', authMiddleware, async (req, res) => {
  try {
    const document = await Document.findById(req.params.id)
      .populate('dossier_id')
      .populate('processed_by', 'name ppr_number');
    
    if (!document) {
      return res.status(404).json({ message: 'Document non trouvé' });
    }

    try {
      await fs.access(document.file_path);
    } catch {
      return res.status(404).json({ message: 'Fichier non trouvé sur le serveur' });
    }

    console.log(`Impression du document ${document.original_filename} par l'utilisateur ${req.user.id}`);

    const mimeType = document.mime_type.toLowerCase();

    if (mimeType.includes('image')) {
      const imageBase64 = await fs.readFile(document.file_path, 'base64');
      const printHtml = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Impression - ${document.original_filename}</title>
          <style>
            @page { margin: 1cm; size: A4; }
            body { margin: 0; font-family: Arial, sans-serif; }
            .header { 
              padding: 10px; 
              border-bottom: 2px solid #333; 
              margin-bottom: 20px;
            }
            .header h2 { margin: 0; }
            .meta { font-size: 12px; color: #666; margin-top: 5px; }
            .content { text-align: center; }
            img { 
              max-width: 100%; 
              max-height: 90vh; 
              object-fit: contain;
              page-break-inside: avoid;
            }
            @media print {
              .no-print { display: none; }
            }
          </style>
          <script>
            window.onload = function() { 
              window.print(); 
            }
          </script>
        </head>
        <body>
          <div class="header">
            <h2>${document.original_filename}</h2>
            <div class="meta">
              PPR: ${document.dossier_id?.ppr_number || 'N/A'} | 
              Fonctionnaire: ${document.dossier_id?.fonctionnaire_name || 'N/A'} | 
              Date: ${new Date(document.upload_date).toLocaleDateString('fr-FR')}
            </div>
          </div>
          <div class="content">
            <img src="data:${document.mime_type};base64,${imageBase64}" alt="${document.original_filename}" />
          </div>
        </body>
        </html>
      `;
      
      res.setHeader('Content-Type', 'text/html');
      res.send(printHtml);
      
    } else if (mimeType.includes('pdf')) {
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(document.original_filename)}"`);
      res.setHeader('Content-Length', document.file_size);
      
      const fileStream = require('fs').createReadStream(document.file_path);
      fileStream.pipe(res);
      
    } else {
      res.status(400).json({ 
        message: 'Ce type de fichier ne peut pas être imprimé directement',
        suggestion: 'Veuillez télécharger le fichier et l\'imprimer depuis l\'application appropriée'
      });
    }

  } catch (error) {
    console.error('Erreur impression document:', error);
    res.status(500).json({ 
      message: 'Erreur lors de la préparation de l\'impression', 
      error: error.message 
    });
  }
});

// DELETE /api/upload/:id - Supprimer un document
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const document = await Document.findById(req.params.id);
    
    if (!document) {
      return res.status(404).json({ message: 'Document non trouvé' });
    }

    try {
      await fs.unlink(document.file_path);
      console.log(`Fichier physique supprimé: ${document.stored_filename}`);
    } catch (error) {
      console.error('Erreur suppression fichier physique:', error);
    }

    await Dossier.findByIdAndUpdate(
      document.dossier_id,
      { $inc: { total_documents: -1 } }
    );

    await document.deleteOne();

    console.log(`Document supprimé: ${document.original_filename} par l'utilisateur ${req.user.id}`);

    res.json({ 
      message: 'Document supprimé avec succès',
      document_id: req.params.id 
    });

  } catch (error) {
    console.error('Erreur suppression document:', error);
    res.status(500).json({ 
      message: 'Erreur lors de la suppression', 
      error: error.message 
    });
  }
});

// POST /api/upload/scan - Scanner un document (simulation)
router.post('/scan', authMiddleware, async (req, res) => {
  try {
    const { 
      dossier_id, 
      scanner_id = 'DEFAULT_SCANNER', 
      resolution = 300, 
      format = 'pdf',
      color_mode = 'color'
    } = req.body;

    if (!dossier_id) {
      return res.status(400).json({ message: 'ID du dossier requis' });
    }

    const dossier = await Dossier.findById(dossier_id);
    if (!dossier) {
      return res.status(404).json({ message: 'Dossier non trouvé' });
    }

    const timestamp = Date.now();
    const scanFilename = `scan_${timestamp}.${format}`;
    const storedFilename = `scan_${timestamp}_stored.${format}`;
    const filePath = path.join(__dirname, '../uploads', storedFilename);

    const testContent = Buffer.from(`Document scannéé simulé - ${new Date().toISOString()}`);
    await fs.writeFile(filePath, testContent);

    const scannedDocument = new Document({
      dossier_id: dossier_id,
      original_filename: scanFilename,
      stored_filename: storedFilename,
      file_path: filePath,
      file_size: testContent.length,
      mime_type: format === 'pdf' ? 'application/pdf' : `image/${format}`,
      resolution: resolution,
      scan_date: new Date(),
      scanner_id: scanner_id,
      processed_by: req.user.id,
      pages_count: 1,
      quality_score: resolution >= 300 ? 95 : 85,
      ocr_text: ''
    });

    await scannedDocument.save();

    await Dossier.findByIdAndUpdate(
      dossier_id,
      { 
        $inc: { total_documents: 1 },
        last_document_date: new Date()
      }
    );

    await scannedDocument.populate('dossier_id');
    await scannedDocument.populate('processed_by', 'name ppr_number');

    console.log(`Document scanné: ${scanFilename} par l'utilisateur ${req.user.id}`);

    res.status(201).json({
      message: 'Document scanné avec succès',
      document: scannedDocument
    });

  } catch (error) {
    console.error('Erreur scan document:', error);
    res.status(500).json({ 
      message: 'Erreur lors du scan', 
      error: error.message 
    });
  }
});

// POST /api/upload/multiple - Upload multiple de documents
router.post('/multiple', authMiddleware, upload.array('files', 10), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ message: 'Aucun fichier fourni' });
    }

    const { dossier_id, description } = req.body;

    if (!dossier_id) {
      for (const file of req.files) {
        await fs.unlink(file.path).catch(console.error);
      }
      return res.status(400).json({ message: 'ID du dossier requis' });
    }

    const dossier = await Dossier.findById(dossier_id);
    if (!dossier) {
      for (const file of req.files) {
        await fs.unlink(file.path).catch(console.error);
      }
      return res.status(404).json({ message: 'Dossier non trouvé' });
    }

    const uploadedDocuments = [];
    const errors = [];

    for (const file of req.files) {
      try {
        const newDocument = new Document({
          dossier_id: dossier_id,
          original_filename: file.originalname,
          stored_filename: file.filename,
          file_path: file.path,
          file_size: file.size,
          mime_type: file.mimetype,
          description: description || '',
          upload_date: new Date(),
          processed_by: req.user.id
        });

        await newDocument.save();
        await newDocument.populate('dossier_id');
        await newDocument.populate('processed_by', 'name ppr_number');
        
        uploadedDocuments.push(newDocument);
        
      } catch (error) {
        errors.push({
          filename: file.originalname,
          error: error.message
        });
        await fs.unlink(file.path).catch(console.error);
      }
    }

    if (uploadedDocuments.length > 0) {
      await Dossier.findByIdAndUpdate(
        dossier_id,
        { 
          $inc: { total_documents: uploadedDocuments.length },
          last_document_date: new Date()
        }
      );
    }

    res.status(201).json({
      message: `${uploadedDocuments.length} document(s) uploadé(s) avec succès`,
      documents: uploadedDocuments,
      errors: errors.length > 0 ? errors : undefined
    });

  } catch (error) {
    console.error('Erreur upload multiple:', error);
    if (req.files) {
      for (const file of req.files) {
        await fs.unlink(file.path).catch(console.error);
      }
    }
    res.status(500).json({ 
      message: 'Erreur lors de l\'upload multiple', 
      error: error.message 
    });
  }
});

// GET /api/upload/stats - Statistiques des uploads
router.get('/stats', authMiddleware, async (req, res) => {
  try {
    const stats = await Document.aggregate([
      {
        $group: {
          _id: null,
          totalDocuments: { $sum: 1 },
          totalSize: { $sum: '$file_size' },
          avgSize: { $avg: '$file_size' },
          maxSize: { $max: '$file_size' },
          minSize: { $min: '$file_size' }
        }
      }
    ]);

    const typeDistribution = await Document.aggregate([
      {
        $group: {
          _id: '$mime_type',
          count: { $sum: 1 },
          totalSize: { $sum: '$file_size' },
          avgSize: { $avg: '$file_size' }
        }
      },
      {
        $sort: { count: -1 }
      }
    ]);

    const recentDocuments = await Document.find()
      .populate('dossier_id')
      .populate('processed_by', 'name ppr_number')
      .sort({ upload_date: -1 })
      .limit(10);

    const uploadsByDay = await Document.aggregate([
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$upload_date" }
          },
          count: { $sum: 1 },
          totalSize: { $sum: '$file_size' }
        }
      },
      {
        $sort: { _id: -1 }
      },
      {
        $limit: 30
      }
    ]);

    res.json({
      general: stats[0] || { 
        totalDocuments: 0, 
        totalSize: 0, 
        avgSize: 0,
        maxSize: 0,
        minSize: 0 
      },
      typeDistribution: typeDistribution,
      recentDocuments: recentDocuments,
      uploadsByDay: uploadsByDay,
      storageUsed: stats[0]?.totalSize || 0,
      storageLimit: 10 * 1024 * 1024 * 1024,
      storagePercentage: ((stats[0]?.totalSize || 0) / (10 * 1024 * 1024 * 1024)) * 100
    });

  } catch (error) {
    console.error('Erreur récupération stats:', error);
    res.status(500).json({ 
      message: 'Erreur lors de la récupération des statistiques', 
      error: error.message 
    });
  }
});

module.exports = router;