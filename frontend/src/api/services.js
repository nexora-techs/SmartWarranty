/**
 * SmartWarranty - React Frontend Service Endpoints
 * Ready-to-import service functions for all backend modules.
 */
import api from './apiClient';

// ==========================================
// 1. Authentication Services
// ==========================================
export const authService = {
  register: async (userData) => {
    const res = await api.post('/auth/register', userData);
    if (res.data?.token) {
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));
    }
    return res;
  },

  login: async (credentials) => {
    const res = await api.post('/auth/login', credentials);
    if (res.data?.token) {
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));
    }
    return res;
  },

  getMe: async () => {
    return await api.get('/auth/me');
  },

  logout: async () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    try {
      await api.post('/auth/logout');
    } catch {
      // ignore
    }
  },

  getCurrentUser: () => {
    try {
      return JSON.parse(localStorage.getItem('user'));
    } catch {
      return null;
    }
  },
};

// ==========================================
// 2. Product Services
// ==========================================
export const productService = {
  getProducts: async (params = {}) => {
    return await api.get('/products', { params });
  },

  getProductById: async (id) => {
    return await api.get(`/products/${id}`);
  },

  createProduct: async (productData) => {
    return await api.post('/products', productData);
  },

  updateProduct: async (id, productData) => {
    return await api.put(`/products/${id}`, productData);
  },

  deleteProduct: async (id) => {
    return await api.delete(`/products/${id}`);
  },
};

// ==========================================
// 3. Warranty Services
// ==========================================
export const warrantyService = {
  getWarranties: async (params = {}) => {
    return await api.get('/warranties', { params });
  },

  getWarrantyById: async (id) => {
    return await api.get(`/warranties/${id}`);
  },

  createWarranty: async (warrantyData) => {
    return await api.post('/warranties', warrantyData);
  },

  updateWarranty: async (id, warrantyData) => {
    return await api.put(`/warranties/${id}`, warrantyData);
  },

  deleteWarranty: async (id) => {
    return await api.delete(`/warranties/${id}`);
  },
};

// ==========================================
// 4. Document & OCR / AI Services
// ==========================================
export const documentService = {
  uploadDocument: async (file, { productId, documentType = 'INVOICE' } = {}) => {
    const formData = new FormData();
    formData.append('file', file);
    if (productId) formData.append('productId', productId);
    formData.append('documentType', documentType);

    return await api.post('/documents/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  getDocuments: async (params = {}) => {
    return await api.get('/documents', { params });
  },

  getDocumentById: async (id) => {
    return await api.get(`/documents/${id}`);
  },

  deleteDocument: async (id) => {
    return await api.delete(`/documents/${id}`);
  },

  triggerOcr: async (documentId) => {
    return await api.post(`/documents/${documentId}/ocr/extract`);
  },

  confirmOcrData: async (documentId, verifiedData) => {
    return await api.post(`/documents/${documentId}/ocr/confirm`, verifiedData);
  },
};

// ==========================================
// 5. Service History Services
// ==========================================
export const serviceHistoryService = {
  getServices: async (params = {}) => {
    return await api.get('/services', { params });
  },

  getProductServices: async (productId) => {
    return await api.get(`/services/product/${productId}`);
  },

  getServiceById: async (id) => {
    return await api.get(`/services/${id}`);
  },

  createService: async (serviceData) => {
    return await api.post('/services', serviceData);
  },

  updateService: async (id, serviceData) => {
    return await api.put(`/services/${id}`, serviceData);
  },

  deleteService: async (id) => {
    return await api.delete(`/services/${id}`);
  },
};

// ==========================================
// 6. Notification Services
// ==========================================
export const notificationService = {
  getNotifications: async (params = {}) => {
    return await api.get('/notifications', { params });
  },

  markAsRead: async (id) => {
    return await api.put(`/notifications/${id}/read`);
  },

  markAllAsRead: async () => {
    return await api.put('/notifications/read-all');
  },

  deleteNotification: async (id) => {
    return await api.delete(`/notifications/${id}`);
  },

  runReminders: async () => {
    return await api.post('/notifications/run-reminders');
  },
};

// ==========================================
// 7. Dashboard Analytics Service
// ==========================================
export const dashboardService = {
  getDashboardSummary: async () => {
    return await api.get('/dashboard');
  },
};
