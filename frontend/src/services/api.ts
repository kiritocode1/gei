import axios, { AxiosResponse } from 'axios';
import { ApiResponse } from '@/types';

// Create axios instance
// In production, use relative URLs since frontend is served from same domain
const baseURL = process.env.NODE_ENV === 'production' 
  ? '/api' 
  : (process.env.REACT_APP_API_URL || 'http://localhost:3001/api');

const api = axios.create({
  baseURL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response: AxiosResponse) => {
    return response;
  },
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Generic API methods
export const apiClient = {
  get: <T>(url: string, params?: any): Promise<ApiResponse<T>> => {
    return api.get(url, { params }).then((response) => response.data);
  },

  post: <T>(url: string, data?: any): Promise<ApiResponse<T>> => {
    return api.post(url, data).then((response) => response.data);
  },

  put: <T>(url: string, data?: any): Promise<ApiResponse<T>> => {
    return api.put(url, data).then((response) => response.data);
  },

  patch: <T>(url: string, data?: any): Promise<ApiResponse<T>> => {
    return api.patch(url, data).then((response) => response.data);
  },

  delete: <T>(url: string): Promise<ApiResponse<T>> => {
    return api.delete(url).then((response) => response.data);
  },
};

// Auth API
export const authApi = {
  login: (credentials: { email: string; password: string }) =>
    api.post('/auth/login', credentials),

  register: (userData: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    phone?: string;
    role?: string;
  }) => api.post('/auth/register', userData),

  getMe: () => api.get('/auth/me'),

  changePassword: (data: {
    currentPassword: string;
    newPassword: string;
  }) => api.put('/auth/change-password', data),

  logout: () => api.post('/auth/logout'),

  refreshToken: () => api.post('/auth/refresh'),
};

// User API
export const userApi = {
  getUsers: (params?: any) => api.get('/users', { params }),

  getUser: (id: string) => api.get(`/users/${id}`),

  createUser: (userData: any) => api.post('/users', userData),

  updateUser: (id: string, userData: any) => api.put(`/users/${id}`, userData),

  deleteUser: (id: string) => api.delete(`/users/${id}`),

  activateUser: (id: string) => api.put(`/users/${id}/activate`),
};

// Location API
export const locationApi = {
  getLocations: (params?: any) => api.get('/locations', { params }),

  getLocation: (id: string) => api.get(`/locations/${id}`),

  createLocation: (locationData: any) => api.post('/locations', locationData),

  updateLocation: (id: string, locationData: any) => api.put(`/locations/${id}`, locationData),

  deleteLocation: (id: string) => api.delete(`/locations/${id}`),

  getLocationInventory: (id: string, params?: any) =>
    api.get(`/locations/${id}/inventory`, { params }),
};

// Customer API
export const customerApi = {
  getCustomers: (params?: any) => api.get('/customers', { params }),

  getCustomer: (id: string) => api.get(`/customers/${id}`),

  createCustomer: (customerData: any) => api.post('/customers', customerData),

  updateCustomer: (id: string, customerData: any) => api.put(`/customers/${id}`, customerData),

  deleteCustomer: (id: string) => api.delete(`/customers/${id}`),

  getCustomerOrders: (id: string, params?: any) =>
    api.get(`/customers/${id}/orders`, { params }),

  getCustomerSales: (id: string, params?: any) =>
    api.get(`/customers/${id}/sales`, { params }),
};

// Order API
export const orderApi = {
  getOrders: (params?: any) => api.get('/orders', { params }),

  getOrder: (id: string) => api.get(`/orders/${id}`),

  createOrder: (orderData: any) => api.post('/orders', orderData),

  updateOrder: (id: string, orderData: any) => api.put(`/orders/${id}`, orderData),

  submitOrder: (id: string) => api.put(`/orders/${id}/submit`),

  approveOrder: (id: string, data: { adminNotes?: string; totalEstimatedCost: number }) =>
    api.put(`/orders/${id}/approve`, data),

  rejectOrder: (id: string, data: { adminNotes: string }) =>
    api.put(`/orders/${id}/reject`, data),

  cancelOrder: (id: string, data: { reason?: string }) =>
    api.put(`/orders/${id}/cancel`, data),
};

// Production API
export const productionApi = {
  getProductionStages: () => api.get('/production/stages'),

  createProductionStage: (stageData: any) => api.post('/production/stages', stageData),

  updateProductionStage: (id: string, stageData: any) =>
    api.put(`/production/stages/${id}`, stageData),

  deleteProductionStage: (id: string) => api.delete(`/production/stages/${id}`),

  getProductionTasks: (params?: any) => api.get('/production/tasks', { params }),

  getProductionTask: (id: string) => api.get(`/production/tasks/${id}`),

  createProductionTask: (taskData: any) => api.post('/production/tasks', taskData),

  assignTask: (id: string, data: { locationId: string; assignedWorkerId?: string; notes?: string }) =>
    api.put(`/production/tasks/${id}/assign`, data),

  updateTask: (id: string, taskData: any) => api.put(`/production/tasks/${id}`, taskData),

  getProductionDashboard: (params?: any) => api.get('/production/dashboard', { params }),
};

// Material API
export const materialApi = {
  getMaterials: (params?: any) => api.get('/materials', { params }),

  getMaterial: (id: string) => api.get(`/materials/${id}`),

  createMaterial: (materialData: any) => api.post('/materials', materialData),

  updateMaterial: (id: string, materialData: any) => api.put(`/materials/${id}`, materialData),

  updateMaterialStock: (id: string, data: { currentStock: number; operation: string; notes?: string }) =>
    api.put(`/materials/${id}/stock`, data),

  getLowStockMaterials: () => api.get('/materials/low-stock/alerts'),

  getBOM: (productType: string) => api.get(`/materials/bom/${productType}`),

  createBOMEntry: (bomData: any) => api.post('/materials/bom', bomData),

  updateBOMEntry: (id: string, bomData: any) => api.put(`/materials/bom/${id}`, bomData),

  recordMaterialConsumption: (consumptionData: any) =>
    api.post('/materials/consumption', consumptionData),

  getMaterialConsumptionHistory: (params?: any) =>
    api.get('/materials/consumption/history', { params }),
};

// Inventory API
export const inventoryApi = {
  getInventory: (params?: any) => api.get('/inventory', { params }),

  getInventoryByLocation: (locationId: string, params?: any) =>
    api.get(`/inventory/locations/${locationId}`, { params }),

  createFinishedProduct: (productData: any) => api.post('/inventory/finished-products', productData),

  reserveInventory: (id: string, data: { quantity: number; reason?: string }) =>
    api.put(`/inventory/${id}/reserve`, data),

  releaseInventory: (id: string, data: { quantity: number }) =>
    api.put(`/inventory/${id}/release`, data),

  createStockTransfer: (transferData: any) => api.post('/inventory/transfers', transferData),

  getStockTransfers: (params?: any) => api.get('/inventory/transfers', { params }),

  updateStockTransfer: (id: string, transferData: any) =>
    api.put(`/inventory/transfers/${id}`, transferData),
};

// Sales API
export const salesApi = {
  createSale: (saleData: any) => api.post('/sales', saleData),

  getSales: (params?: any) => api.get('/sales', { params }),

  getSale: (id: string) => api.get(`/sales/${id}`),

  processReturn: (returnData: any) => api.post('/sales/returns', returnData),

  getDailySalesSummary: (params?: any) => api.get('/sales/summary/daily', { params }),

  getTopSellingProducts: (params?: any) => api.get('/sales/analytics/top-products', { params }),
};

// Reports API
export const reportsApi = {
  getProductionDashboard: (params?: any) => api.get('/reports/production/dashboard', { params }),

  getOrderLifecycle: (params?: any) => api.get('/reports/production/order-lifecycle', { params }),

  getSalesPerformance: (params?: any) => api.get('/reports/sales/performance', { params }),

  getInventoryValuation: (params?: any) => api.get('/reports/inventory/valuation', { params }),

  getMaterialConsumption: (params?: any) => api.get('/reports/materials/consumption', { params }),

  getFinancialAnalysis: (params?: any) => api.get('/reports/financial/analysis', { params }),
};

export default api;