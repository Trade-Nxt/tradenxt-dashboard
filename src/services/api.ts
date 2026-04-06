import axios from 'axios'
import { ApiResponse, User, Customer, Product, Order, DashboardStats } from '@/types'

// Environment-based API URL configuration
const getBaseURL = () => {
  // Use environment variable if available (this will be set based on mode)
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }
  
  // Fallback logic
  if (import.meta.env.DEV) {
    // In development mode, use proxy
    return '/api/v1';
  }
  
  // Production fallback
  return 'https://tradenxt-server.azurewebsites.net/api/v1';
}

const api = axios.create({
  baseURL: getBaseURL(),
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('adminToken')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && error.config?.url?.includes('/auth/')) {
      localStorage.removeItem('adminToken')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export { api }

export const authApi = {
  login: (credentials: { email: string; password: string }) =>
    api.post<ApiResponse<{ accessToken: string; user: User }>>('/auth/login', credentials),
  
  getProfile: () =>
    api.get<ApiResponse<User>>('/auth/me'),
}

export const dashboardApi = {
  getStats: () =>
    api.get<ApiResponse<DashboardStats>>('/admin/dashboard'),
}

export const customersApi = {
  getAll: (params?: { page?: number; limit?: number; search?: string }) =>
    api.get<ApiResponse<{ customers: Customer[]; total: number; pages: number }>>('/customers', { params }),
  
  getById: (id: string) =>
    api.get<ApiResponse<Customer>>(`/customers/${id}`),
  
  create: (data: Partial<Customer>) =>
    api.post<ApiResponse<Customer>>('/customers', data),
  
  update: (id: string, data: Partial<Customer>) =>
    api.put<ApiResponse<Customer>>(`/customers/${id}`, data),
  
  delete: (id: string) =>
    api.delete<ApiResponse<void>>(`/customers/${id}`),
}

export const usersApi = {
  getAll: (params?: { page?: number; limit?: number; customerId?: string }) =>
    api.get<ApiResponse<{ users: User[]; total: number; pages: number }>>('/users', { params }),
  
  getById: (id: string) =>
    api.get<ApiResponse<User>>(`/users/${id}`),
}

export const productsApi = {
  getAll: (params?: { page?: number; limit?: number; search?: string; category?: string }) =>
    api.get<ApiResponse<{ products: Product[]; total: number; pages: number }>>('/products', { params }),
  
  getById: (id: string) =>
    api.get<ApiResponse<Product>>(`/products/${id}`),
  
  create: (data: Partial<Product>) =>
    api.post<ApiResponse<Product>>('/products', data),
  
  update: (id: string, data: Partial<Product>) =>
    api.put<ApiResponse<Product>>(`/products/${id}`, data),
  
  delete: (id: string) =>
    api.delete<ApiResponse<void>>(`/products/${id}`),
  
  uploadImages: (id: string, formData: FormData) =>
    api.post<ApiResponse<any>>(`/products/${id}/images`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }),
  
  deleteImage: (id: string, imageIndex: number) =>
    api.delete<ApiResponse<void>>(`/products/${id}/images/${imageIndex}`),

  uploadExcel: (file: File) => {
    const formData = new FormData()
    formData.append('file', file)
    return api.post('/products/excel-upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 60000
    })
  },

  downloadTemplate: () =>
    api.get('/products/excel-template', { responseType: 'blob' }),
}

export const ordersApi = {
  getAll: (params?: { page?: number; limit?: number; status?: string; customerId?: string }) =>
    api.get<ApiResponse<{ orders: Order[]; total: number; pages: number }>>('/orders', { params }),
  
  getById: (id: string) =>
    api.get<ApiResponse<Order>>(`/orders/${id}`),
  
  updateStatus: (id: string, status: string, comments?: string) =>
    api.put<ApiResponse<Order>>(`/orders/${id}/status`, { status, comments }),
  
  assignVendor: (id: string, vendorId: string) =>
    api.post<ApiResponse<Order>>(`/orders/${id}/assign-vendor`, { vendorId }),
  
  approve: (id: string, comments?: string) =>
    api.post<ApiResponse<Order>>(`/orders/${id}/approve`, { comments }),
  
  reject: (id: string, rejectionReason: string) =>
    api.post<ApiResponse<Order>>(`/orders/${id}/reject`, { rejectionReason }),
  
  uploadDeliveryProof: (id: string, imageFile: File) => {
    const formData = new FormData();
    formData.append('image', imageFile);
    return api.post<ApiResponse<any>>(`/orders/${id}/delivery-proof`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },

  quotePrice: (id: string, quotedPrice: number, hsnCode: string) =>
    api.patch<ApiResponse<any>>(`/orders/${id}/quote-price`, { quotedPrice, hsnCode }),

  approveQuote: (id: string, data: { approved: boolean; rejectionReason?: string }) =>
    api.post<ApiResponse<any>>(`/orders/${id}/approve-quote`, data),
}

export const reportsApi = {
  getSalesReport: (params: { startDate: string; endDate: string; customerId?: string }) =>
    api.get<ApiResponse<any>>('/admin/reports/sales', { params }),
  
  getCustomerReport: (params: { startDate: string; endDate: string }) =>
    api.get<ApiResponse<any>>('/admin/reports/customers', { params }),
  
  getProductReport: (params: { startDate: string; endDate: string }) =>
    api.get<ApiResponse<any>>('/admin/reports/products', { params }),
}

export const categoriesApi = {
  getAll: (params?: { page?: number; limit?: number; search?: string; level1?: string; level2?: string; level3?: string }) =>
    api.get<ApiResponse<{ categories: any[]; pagination: any }>>('/categories', { params }),
  
  getById: (id: string) =>
    api.get<ApiResponse<any>>(`/categories/${id}`),
  
  create: (data: any) =>
    api.post<ApiResponse<any>>('/categories', data),
  
  update: (id: string, data: any) =>
    api.put<ApiResponse<any>>(`/categories/${id}`, data),
  
  delete: (id: string) =>
    api.delete<ApiResponse<void>>(`/categories/${id}`),
  
  getLevel1: () =>
    api.get<ApiResponse<{ categories: string[] }>>('/categories/level1'),
  
  getLevel2: (level1: string) =>
    api.get<ApiResponse<{ categories: string[] }>>(`/categories/level2/${level1}`),
  
  getLevel3: (level1: string, level2: string) =>
    api.get<ApiResponse<{ categories: any[] }>>(`/categories/level3/${level1}/${level2}`),
  
  getHierarchy: () =>
    api.get<ApiResponse<{ hierarchy: any }>>('/categories/hierarchy'),

  uploadExcel: (file: File) => {
    const formData = new FormData()
    formData.append('file', file)
    return api.post('/categories/excel-upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 60000
    })
  },

  downloadTemplate: () =>
    api.get('/categories/excel-template', { responseType: 'blob' }),
}

export const combinedUploadApi = {
  uploadExcel: (file: File) => {
    const formData = new FormData()
    formData.append('file', file)
    return api.post('/combined-upload/excel-upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 120000
    })
  },

  downloadTemplate: () =>
    api.get('/combined-upload/excel-template', { responseType: 'blob' }),
}

export const hsnApi = {
  lookup: (code: string) =>
    api.get<ApiResponse<any>>(`/hsn/lookup`, { params: { code } }),

  search: (q: string) =>
    api.get<ApiResponse<any>>(`/hsn/search`, { params: { q } }),

  getAll: (params?: { page?: number; limit?: number; category?: string; gstRate?: number; isActive?: string }) =>
    api.get<ApiResponse<any>>('/hsn', { params }),

  create: (data: { hsnCode: string; description: string; gstRate: number; category?: string }) =>
    api.post<ApiResponse<any>>('/hsn', data),

  update: (id: string, data: { description?: string; gstRate?: number; category?: string; isActive?: boolean }) =>
    api.patch<ApiResponse<any>>(`/hsn/${id}`, data),
}

export const challansApi = {
  getAll: (params?: {
    page?: number; limit?: number; status?: string; challanType?: string;
    startDate?: string; endDate?: string;
    invoiceStatus?: 'uninvoiced' | 'invoiced';
    branchId?: string;
    periodPreset?: '15days' | 'monthly' | '45days';
  }) =>
    api.get<any>('/challans', { params }),

  getById: (id: string) =>
    api.get<any>(`/challans/${id}`),

  getByOrder: (orderId: string) =>
    api.get<any>(`/orders/${orderId}/challan`),

  generate: (orderId: string) =>
    api.post<any>(`/orders/${orderId}/challan/generate`),

  cancel: (id: string, reason?: string) =>
    api.patch<any>(`/challans/${id}/cancel`, { reason }),
}