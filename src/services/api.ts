import axios from 'axios'
import { ApiResponse, User, Customer, Product, Order, DashboardStats } from '@/types'
import { getCognitoToken } from '@/stores/authStore'

// Environment-based API URL configuration
const getBaseURL = () => {
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }
  // In dev mode or when no env var set, use proxy
  return '/api/v1';
}

const api = axios.create({
  baseURL: getBaseURL(),
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use(async (config) => {
  const token = await getCognitoToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !error.config?.url?.includes('/auth/login')) {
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
  getOrderAnalytics: (period = '90') =>
    api.get<any>('/admin/analytics/orders', { params: { period } }),
}

export const customersApi = {
  getAll: (params?: { page?: number; limit?: number; search?: string; customerType?: string }) =>
    api.get<ApiResponse<{ customers: Customer[]; total: number; pages: number }>>('/customers', { params }),
  
  getById: (id: string) =>
    api.get<ApiResponse<Customer>>(`/customers/${id}`),
  
  create: (data: Partial<Customer>) =>
    api.post<ApiResponse<Customer>>('/customers', data),
  
  update: (id: string, data: Partial<Customer>) =>
    api.put<ApiResponse<Customer>>(`/customers/${id}`, data),
  
  delete: (id: string) =>
    api.delete<ApiResponse<void>>(`/customers/${id}`),

  toggleBYV: (id: string, byvEnabled: boolean) =>
    api.patch<ApiResponse<{ byvEnabled: boolean }>>(`/customers/${id}/byv`, { byvEnabled }),

  uploadLogo: (id: string, file: File) => {
    const formData = new FormData()
    formData.append('logo', file)
    return api.post<{ logoUrl: string }>(`/customers/${id}/logo`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
  },

  exportAll: () =>
    api.get<ApiResponse<{ customers: any[] }>>('/customers', { params: { limit: 1000, page: 1 } }),

  getUsers: (id: string) =>
    api.get<ApiResponse<any>>(`/customers/${id}/users`),
}

export const usersApi = {
  getAll: (params?: { page?: number; limit?: number; customerId?: string }) =>
    api.get<ApiResponse<{ users: User[]; total: number; pages: number }>>('/users', { params }),
  
  getById: (id: string) =>
    api.get<ApiResponse<User>>(`/users/${id}`),

  update: (id: string, data: Partial<User>) =>
    api.put<ApiResponse<User>>(`/users/${id}`, data),

  delete: (id: string) =>
    api.delete<ApiResponse<void>>(`/users/${id}`),
}

export const productsApi = {
  getAll: (params?: { page?: number; limit?: number; search?: string; category?: string; categoryId?: string }) =>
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

  getClients: (id: string) =>
    api.get<any>(`/products/${id}/clients`),

  getClientCounts: (ids: string[]) =>
    api.get<{ counts: Record<string, number> }>('/products/client-counts', { params: { ids: ids.join(',') } }),

  assignClients: (id: string, customerIds: string[]) =>
    api.post<any>(`/products/${id}/clients`, { customerIds }),

  unassignClients: (id: string, customerIds: string[]) =>
    api.delete<any>(`/products/${id}/clients`, { data: { customerIds } }),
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
    api.get<ApiResponse<any>>('/reports/sales', { params }),
  
  getCustomerReport: (params: { startDate: string; endDate: string }) =>
    api.get<ApiResponse<any>>('/reports/customers', { params }),
  
  getInventoryReport: () =>
    api.get<ApiResponse<any>>('/reports/inventory'),
  
  getOrderStatusReport: (params: { startDate: string; endDate: string }) =>
    api.get<ApiResponse<any>>('/reports/order-status', { params }),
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
  
  bulkDelete: (categoryIds: string[]) =>
    api.post<ApiResponse<any>>('/categories/bulk-delete', { categoryIds }),
  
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

export const vendorRateCardsApi = {
  getAll: (params?: { vendorId?: string; productId?: string; status?: string; expired?: string; page?: number; limit?: number }) =>
    api.get<any>('/vendor-rate-cards', { params }),

  getById: (id: string) =>
    api.get<any>(`/vendor-rate-cards/${id}`),

  create: (data: any) =>
    api.post<any>('/vendor-rate-cards', data),

  update: (id: string, data: any) =>
    api.put<any>(`/vendor-rate-cards/${id}`, data),

  deactivate: (id: string) =>
    api.patch<any>(`/vendor-rate-cards/${id}/deactivate`),

  remove: (id: string) =>
    api.delete<any>(`/vendor-rate-cards/${id}`),

  priceLookup: (params: { vendorId: string; productId: string }) =>
    api.get<any>('/vendor-rate-cards/price-lookup', { params }),

  getStats: () =>
    api.get<any>('/vendor-rate-cards/stats'),
}

export const vendorOnboardingApi = {
  getAll: (params?: { status?: string; search?: string; page?: number; limit?: number }) =>
    api.get<any>('/vendor-requests', { params }),

  getById: (id: string) =>
    api.get<any>(`/vendor-requests/${id}`),

  updateStatus: (id: string, data: { status: string; rejectionReason?: string; notes?: string }) =>
    api.patch<any>(`/vendor-requests/${id}/status`, data),

  updateNotes: (id: string, notes: string) =>
    api.patch<any>(`/vendor-requests/${id}/notes`, { notes }),
}

export const bulkVendorsApi = {
  downloadTemplate: () =>
    api.get('/vendors/bulk/template', { responseType: 'blob' }),

  validate: (file: File) => {
    const formData = new FormData()
    formData.append('file', file)
    return api.post<any>('/vendors/bulk/validate', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 60000,
    })
  },

  import: (file: File) => {
    const formData = new FormData()
    formData.append('file', file)
    return api.post<any>('/vendors/bulk/import', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 120000,
    })
  },
}

export const vendorsApi = {
  getAll: (params?: { page?: number; limit?: number; search?: string; status?: string; ownerType?: string }) =>
    api.get<any>('/vendors', { params }),

  getById: (id: string) =>
    api.get<any>(`/vendors/${id}`),

  create: (data: any) =>
    api.post<any>('/vendors', data),

  update: (id: string, data: any) =>
    api.put<any>(`/vendors/${id}`, data),

  delete: (id: string) =>
    api.delete<any>(`/vendors/${id}`),

  getCredentials: (id: string) =>
    api.get<any>(`/vendors/${id}/credentials`),

  setPassword: (id: string, password: string) =>
    api.post<any>(`/vendors/${id}/set-password`, { password }),

  unlockAccount: (id: string) =>
    api.post<any>(`/vendors/${id}/unlock`),

  getMapping: (id: string) =>
    api.get<any>(`/vendors/${id}/mapping`),

  updateMapping: (id: string, data: any) =>
    api.put<any>(`/vendors/${id}/mapping`, data),

  uploadDocument: (id: string, formData: FormData) =>
    api.post<any>(`/vendors/${id}/documents`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }),

  uploadLogo: (id: string, file: File) => {
    const formData = new FormData()
    formData.append('logo', file)
    return api.post<{ logoUrl: string }>(`/vendors/${id}/logo`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
  },
}

export const vendorComparisonApi = {
  compareForProduct: (params: { productId: string; city?: string; state?: string; pincode?: string; quantity?: number }) =>
    api.get<any>('/vendor-comparison', { params }),

  compareForOrder: (data: { items: Array<{ productId: string; quantity: number }>; city?: string; state?: string; pincode?: string }) =>
    api.post<any>('/vendor-comparison/order', data),

  compareByCategory: (params: { categoryId: string; city?: string; state?: string; pincode?: string }) =>
    api.get<any>('/vendor-comparison/by-category', { params }),

  compareByCity: (params: { city: string }) =>
    api.get<any>('/vendor-comparison/by-city', { params }),

  getCities: () =>
    api.get<any>('/vendor-comparison/cities'),

  downloadScoringPdf: () =>
    api.get('/vendor-comparison/scoring-pdf', { responseType: 'blob' }),
}

export const rateAgreementsApi = {
  getAll: () =>
    api.get<any>('/vendor-rate-contracts'),

  upload: (file: File) => {
    const formData = new FormData()
    formData.append('file', file)
    return api.post<any>('/vendor-rate-contracts/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
  },

  remove: (id: string) =>
    api.delete<any>(`/vendor-rate-contracts/${id}`),
}

export const clientRateCardsApi = {
  getAll: (params?: { customerId?: string; productId?: string; isActive?: string; expired?: string; page?: number; limit?: number }) =>
    api.get<any>('/client-rate-cards', { params }),

  getById: (id: string) =>
    api.get<any>(`/client-rate-cards/${id}`),

  create: (data: any) =>
    api.post<any>('/client-rate-cards', data),

  bulkCreate: (data: any) =>
    api.post<any>('/client-rate-cards/bulk', data),

  update: (id: string, data: any) =>
    api.put<any>(`/client-rate-cards/${id}`, data),

  deactivate: (id: string) =>
    api.patch<any>(`/client-rate-cards/${id}/deactivate`),

  remove: (id: string) =>
    api.delete<any>(`/client-rate-cards/${id}`),

  priceLookup: (params: { customerId: string; productId: string }) =>
    api.get<any>('/client-rate-cards/price-lookup', { params }),

  getStats: () =>
    api.get<any>('/client-rate-cards/stats'),
}

export const routingApi = {
  getEligibleVendors: (orderId: string) =>
    api.get<any>(`/routing/eligible-vendors/${orderId}`),

  autoAssign: (orderId: string) =>
    api.post<any>(`/routing/auto-assign/${orderId}`),

  manualAssign: (orderId: string, vendorId: string, items?: string[]) =>
    api.post<any>(`/routing/manual-assign/${orderId}`, { vendorId, items }),

  splitOrder: (orderId: string, vendorAssignments: { vendorId: string; itemIds: string[] }[]) =>
    api.post<any>(`/routing/split-order/${orderId}`, { vendorAssignments }),
}

export const billParserApi = {
  parse: (file: File) => {
    const formData = new FormData()
    formData.append('file', file)
    return api.post<any>('/bill-parser/parse', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 60000
    })
  }
}

export const adminUsersApi = {
  verifyAccessCode: (code: string) =>
    api.post<{ valid: boolean }>('/auth/verify-access-code', { code }),
  create: (data: { email: string; firstName: string; lastName: string }) =>
    api.post<ApiResponse<{ message: string }>>('/auth/admin-users', {
      ...data,
      bootstrapSecret: import.meta.env.VITE_BOOTSTRAP_SECRET,
    }),
  list: (code: string) =>
    api.post<{ success: boolean; users: any[] }>('/auth/admin-users/list', { code }),
  deleteUser: (email: string, code: string) =>
    api.delete<{ success: boolean; message: string }>(`/auth/admin-users/delete/${encodeURIComponent(email)}`, { data: { code } }),
  listMongoUsers: (code: string) =>
    api.post<{ success: boolean; users: any[] }>('/auth/mongo-users/list', { code }),
  deleteMongoUser: (email: string, code: string) =>
    api.delete<{ success: boolean; message: string }>(`/auth/mongo-users/delete/${encodeURIComponent(email)}`, { data: { code } }),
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