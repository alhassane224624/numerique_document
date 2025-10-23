// src/services/api.js
const API_URL = 'http://localhost:8000/api';

class ApiService {
  async request(endpoint, options = {}) {
    const token = localStorage.getItem('token');
    const defaultOptions = {
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
      }
    };
    
    const response = await fetch(`${API_URL}${endpoint}`, { 
      ...defaultOptions, 
      ...options 
    });
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({ 
        message: 'Erreur réseau' 
      }));
      throw new Error(error.message || `Erreur HTTP: ${response.status}`);
    }
    
    return response.json();
  }

  // AUTH
  login(ppr_number, password) {
    return this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ ppr_number, password })
    });
  }

  logout() {
    return this.request('/auth/logout', { method: 'POST' });
  }

  getCurrentUser() {
    return this.request('/auth/user');
  }

  // DASHBOARD
  getDashboardStats() {
    return this.request('/dashboard/overview');
  }

  getTimeSeriesStats(period = '7d') {
    return this.request(`/dashboard/statistics/time-series?period=${period}`);
  }

  getDistributionStats() {
    return this.request('/dashboard/statistics/distribution');
  }

  getPerformanceStats() {
    return this.request('/dashboard/statistics/performance');
  }

  generateReport(type = 'daily', format = 'json') {
    return this.request(`/dashboard/reports/generate?type=${type}&format=${format}`);
  }

  // DOSSIERS
  getDossiers() {
    return this.request('/dossiers');
  }

  getDossier(id) {
    return this.request(`/dossiers/${id}`);
  }

  createDossier(data) {
    return this.request('/dossiers', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  updateDossier(id, data) {
    return this.request(`/dossiers/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  }

  deleteDossier(id) {
    return this.request(`/dossiers/${id}`, {
      method: 'DELETE'
    });
  }

  // DOCUMENTS
  getDocuments() {
    return this.request('/documents');
  }

  getDocument(id) {
    return this.request(`/documents/${id}`);
  }

  searchDocuments(ppr) {
    return this.request(`/documents/search?ppr=${ppr}`);
  }

  async getDocumentPreviewUrl(id) {
    const token = localStorage.getItem('token');
    if (!token) {
      throw new Error('Token manquant - veuillez vous reconnecter');
    }
    return `${API_URL}/upload/preview/${id}?token=${encodeURIComponent(token)}`;
  }

  async getDocumentPrintUrl(id) {
    const token = localStorage.getItem('token');
    if (!token) {
      throw new Error('Token manquant - veuillez vous reconnecter');
    }
    return `${API_URL}/upload/print/${id}?token=${encodeURIComponent(token)}`;
  }

  async uploadDocument(formData) {
    const token = localStorage.getItem('token');
    if (!token) {
      throw new Error('Token manquant - veuillez vous reconnecter');
    }

    try {
      const response = await fetch(`${API_URL}/upload/document`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({ 
          message: `Erreur HTTP: ${response.status}` 
        }));
        throw new Error(error.message || 'Erreur lors de l\'upload');
      }

      return await response.json();
    } catch (error) {
      console.error('Erreur upload:', error);
      throw error;
    }
  }

  async downloadDocument(id, filename) {
    const token = localStorage.getItem('token');
    if (!token) {
      throw new Error('Token manquant - veuillez vous reconnecter');
    }

    try {
      const response = await fetch(`${API_URL}/upload/download/${id}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({ 
          message: `Erreur HTTP: ${response.status}` 
        }));
        throw new Error(error.message || 'Erreur lors du téléchargement');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename || 'document';
      document.body.appendChild(a);
      a.click();
      
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
    } catch (error) {
      console.error('Erreur téléchargement:', error);
      throw error;
    }
  }

  // CORRECTION: utiliser la bonne route /upload/:id
  deleteDocument(id) {
    return this.request(`/upload/${id}`, {
      method: 'DELETE'
    });
  }

  createDocument(data) {
    return this.request('/documents', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  updateDocument(id, data) {
    return this.request(`/documents/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  }

  scanDocument(data) {
    return this.request('/upload/scan', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  getUploadStats() {
    return this.request('/upload/stats');
  }

  // EMPLACEMENTS
  getEmplacements() {
    return this.request('/emplacements');
  }

  getEmplacement(id) {
    return this.request(`/emplacements/${id}`);
  }

  createEmplacement(data) {
    return this.request('/emplacements', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  updateEmplacement(id, data) {
    return this.request(`/emplacements/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  }

  deleteEmplacement(id) {
    return this.request(`/emplacements/${id}`, {
      method: 'DELETE'
    });
  }

  // ARMOIRES
  getArmoires(emplacementId = null) {
    const query = emplacementId ? `?emplacement_id=${emplacementId}` : '';
    return this.request(`/armoires${query}`);
  }

  getArmoiresDisponibles() {
    return this.request('/armoires?disponible=true');
  }

  getArmoiresStats() {
    return this.request('/armoires/stats');
  }

  getArmoire(id) {
    return this.request(`/armoires/${id}`);
  }

  createArmoire(data) {
    return this.request('/armoires', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  updateArmoire(id, data) {
    return this.request(`/armoires/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  }

  deleteArmoire(id) {
    return this.request(`/armoires/${id}`, {
      method: 'DELETE'
    });
  }

  reorganizeArmoire(id) {
    return this.request(`/armoires/${id}/reorganize`, {
      method: 'POST'
    });
  }

  // ADMINS
  getAdmins() {
    return this.request('/admins');
  }

  getAdmin(id) {
    return this.request(`/admins/${id}`);
  }

  getActivityLogs(filters = {}) {
    const params = new URLSearchParams(filters).toString();
    return this.request(`/admins/activity${params ? '?' + params : ''}`);
  }

  createAdmin(data) {
    return this.request('/admins', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  updateAdmin(id, data) {
    return this.request(`/admins/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  }

  deleteAdmin(id) {
    return this.request(`/admins/${id}`, {
      method: 'DELETE'
    });
  }

  resetAdminPassword(id) {
    return this.request(`/admins/${id}/reset-password`, {
      method: 'POST'
    });
  }
}

const apiService = new ApiService();
export default apiService;