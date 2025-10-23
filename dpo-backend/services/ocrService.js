// services/ocrService.js
const Tesseract = require('tesseract.js');
const path = require('path');
const fs = require('fs').promises;

class OCRService {
  constructor() {
    this.worker = null;
    this.isInitialized = false;
  }

  async initialize() {
    if (this.isInitialized) return;
    
    try {
      this.worker = await Tesseract.createWorker({
        logger: (m) => {
          // Logger simplifié pour éviter l'erreur de clonage
          console.log(`OCR: ${m.status}`);
        }
      });
      
      await this.worker.loadLanguage('eng');
      await this.worker.initialize('eng');
      
      this.isInitialized = true;
      console.log('✅ Service OCR initialisé');
    } catch (error) {
      console.error('❌ Erreur initialisation OCR:', error);
      throw error;
    }
  }

  async extractText(imagePath) {
    if (!this.isInitialized) {
      await this.initialize();
    }

    try {
      const { data: { text } } = await this.worker.recognize(imagePath);
      return text;
    } catch (error) {
      console.error('Erreur extraction texte:', error);
      throw error;
    }
  }

  extractPPR(text) {
    const pprPattern = /\b\d{7}\b/g;
    const matches = text.match(pprPattern);
    
    if (matches && matches.length > 0) {
      return matches[0];
    }
    
    const pprPatternWithSeparators = /\d{1,2}[\s-]?\d{2,3}[\s-]?\d{2,3}/g;
    const matchesWithSep = text.match(pprPatternWithSeparators);
    
    if (matchesWithSep) {
      for (let match of matchesWithSep) {
        const cleaned = match.replace(/[\s-]/g, '');
        if (cleaned.length === 7 && /^\d{7}$/.test(cleaned)) {
          return cleaned;
        }
      }
    }
    
    return null;
  }

  extractName(text) {
    const namePatterns = [
      /(?:Nom|Name)\s*:?\s*([A-Za-zÀ-ÿ\s]+)/i,
      /(?:Fonctionnaire|Employee)\s*:?\s*([A-Za-zÀ-ÿ\s]+)/i,
    ];
    
    for (let pattern of namePatterns) {
      const match = text.match(pattern);
      if (match && match[1]) {
        return match[1].trim();
      }
    }
    
    return null;
  }

  async analyzeDocument(filePath) {
    try {
      await fs.access(filePath);
      const text = await this.extractText(filePath);
      const ppr = this.extractPPR(text);
      const name = this.extractName(text);
      const qualityScore = this.calculateQualityScore(text);
      
      return {
        success: true,
        text: text,
        ppr_number: ppr,
        fonctionnaire_name: name,
        quality_score: qualityScore,
        extracted_at: new Date()
      };
    } catch (error) {
      console.error('Erreur analyse document:', error);
      return {
        success: false,
        error: error.message,
        text: null,
        ppr_number: null,
        fonctionnaire_name: null,
        quality_score: 0
      };
    }
  }

  calculateQualityScore(text) {
    if (!text) return 0;
    
    const totalChars = text.length;
    const words = text.split(/\s+/).filter(w => w.length > 2);
    const numbers = text.match(/\d+/g) || [];
    
    let score = 0;
    
    if (totalChars > 100) score += 20;
    if (totalChars > 500) score += 20;
    if (words.length > 10) score += 20;
    if (words.length > 50) score += 20;
    if (numbers.length > 0) score += 10;
    if (/\d{7}/.test(text)) score += 10;
    
    return Math.min(100, score);
  }

  async terminate() {
    if (this.worker) {
      await this.worker.terminate();
      this.isInitialized = false;
      console.log('✅ Service OCR terminé');
    }
  }
}

module.exports = new OCRService();