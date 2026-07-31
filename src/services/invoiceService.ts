import axios from 'axios';

// Environment-based API URL configuration
const getApiUrl = () => {
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }
  return '/api/v1';
};

const API_URL = getApiUrl();

const getAuthHeader = () => {
  const token = localStorage.getItem('adminToken');
  return { Authorization: `Bearer ${token}` };
};

export const invoiceService = {
  // Generate invoice from order
  generateInvoice: async (orderId: string, data: { paymentTerms?: string; notes?: string }) => {
    const response = await axios.post(`${API_URL}/invoices/generate/${orderId}`, data, {
      headers: getAuthHeader()
    });
    return response.data;
  },

  // Get all invoices
  getAllInvoices: async (params?: { status?: string; customerId?: string; branchId?: string; page?: number; limit?: number }) => {
    const response = await axios.get(`${API_URL}/invoices`, {
      headers: getAuthHeader(),
      params
    });
    return response.data;
  },

  // Get consolidated invoices only
  getConsolidatedInvoices: async (params?: { customerId?: string; branchId?: string; status?: string; page?: number; limit?: number }) => {
    const response = await axios.get(`${API_URL}/invoices/consolidated`, {
      headers: getAuthHeader(),
      params
    });
    return response.data;
  },

  // Get single invoice
  getInvoiceById: async (invoiceId: string) => {
    const response = await axios.get(`${API_URL}/invoices/${invoiceId}`, {
      headers: getAuthHeader()
    });
    return response.data;
  },

  // Get invoice by order ID
  getInvoiceByOrderId: async (orderId: string) => {
    const response = await axios.get(`${API_URL}/invoices/order/${orderId}`, {
      headers: getAuthHeader()
    });
    return response.data;
  },

  // Update invoice status
  updateInvoiceStatus: async (invoiceId: string, status: string) => {
    const response = await axios.patch(`${API_URL}/invoices/${invoiceId}/status`, { status }, {
      headers: getAuthHeader()
    });
    return response.data;
  },

  // Generate combined invoice from multiple challans
  generateCombinedInvoice: async (data: {
    challanIds: string[];
    paymentTerms: string;
    notes?: string;
    billingPeriod?: { startDate: string; endDate: string };
  }) => {
    const response = await axios.post(`${API_URL}/invoices/generate-combined`, data, {
      headers: getAuthHeader()
    });
    return response.data;
  },

  // Get challans covered by a combined invoice
  getInvoiceChallans: async (invoiceId: string) => {
    const response = await axios.get(`${API_URL}/invoices/${invoiceId}/challans`, {
      headers: getAuthHeader()
    });
    return response.data;
  },

  // Trigger consolidated NET invoice generation manually
  triggerConsolidatedInvoicing: async () => {
    const response = await axios.post(`${API_URL}/invoices/trigger-consolidated`, {}, {
      headers: getAuthHeader()
    });
    return response.data;
  },

  // Get orders covered by a consolidated invoice
  getConsolidatedOrders: async (invoiceId: string) => {
    const response = await axios.get(`${API_URL}/invoices/${invoiceId}/orders`, {
      headers: getAuthHeader()
    });
    return response.data;
  },

  // Get 3-way match result for an invoice
  getThreeWayMatch: async (invoiceId: string) => {
    const response = await axios.get(`${API_URL}/invoices/${invoiceId}/three-way-match`, {
      headers: getAuthHeader()
    });
    return response.data;
  },

  // Submit a review action (approve / reject / override) on a pending_review invoice
  reviewThreeWayMatch: async (invoiceId: string, body: { action: 'approve' | 'reject' | 'override'; overrideReason?: string }) => {
    const response = await axios.post(`${API_URL}/invoices/${invoiceId}/three-way-match/review`, body, {
      headers: getAuthHeader()
    });
    return response.data;
  }
};
