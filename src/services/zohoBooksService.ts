import { api } from './api'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ZohoConnection {
  connected: boolean
  organizationName?: string
  organizationId?: string
  apiDomain?: string
  accountsUrl?: string
  testedAt?: string
  lastConnectedAt?: string
  lastConnectionError?: string | null
  isConfigured?: boolean
}

export interface ZohoAddress {
  attention?: string
  address?: string
  street2?: string
  city?: string
  state?: string
  zip?: string
  country?: string
  phone?: string
  fax?: string
}

export interface ZohoContactPerson {
  contactPersonId?: string
  salutation?: string
  firstName?: string
  lastName?: string
  email?: string
  phone?: string
  mobile?: string
  designation?: string
  isPrimaryContact?: boolean
}

export interface ZohoContact {
  _id: string
  zohoContactId: string
  contactType: 'customer' | 'vendor'
  contactName: string
  companyName: string
  contactNumber: string
  customerSubType: string
  email: string
  phone: string
  mobile: string
  website: string
  gstNo: string
  gstTreatment: string
  taxTreatment: string
  placeOfContact: string
  currencyId: string
  currencyCode: string
  paymentTerms: number | null
  paymentTermsLabel: string
  creditLimit: number
  outstandingAmount: number
  billingAddress: ZohoAddress
  shippingAddress: ZohoAddress
  contactPersons: ZohoContactPerson[]
  status: string
  isActive: boolean
  isMapped?: boolean
  lastSyncedAt: string | null
  zohoCreatedTime: string | null
  zohoLastModifiedTime: string | null
  createdAt?: string
  updatedAt?: string
}

export interface ZohoItem {
  _id: string
  zohoItemId: string
  itemName: string
  sku: string
  description: string
  itemType: string
  productType: string
  hsnOrSac: string
  unit: string
  salesRate: string | null
  purchaseRate: string | null
  salesDescription: string
  purchaseDescription: string
  salesAccountId: string
  salesAccountName: string
  purchaseAccountId: string
  purchaseAccountName: string
  inventoryAccountId: string
  inventoryAccountName: string
  taxId: string
  taxName: string
  taxPercentage: number | null
  taxType: string
  exemptionReason: string
  reorderLevel: number | null
  openingStock: number | null
  initialStockRate: string | null
  status: string
  isActive: boolean
  isMapped?: boolean
  lastSyncedAt: string | null
  zohoCreatedTime: string | null
  zohoLastModifiedTime: string | null
  createdAt?: string
  updatedAt?: string
}

export interface ZohoClientMapping {
  _id: string
  tradeNxtClientId: { _id: string; companyName: string; customerCode: string; gstin?: string; customerType?: string }
  tradeNxtBranchId?: { _id: string; companyName: string; branchCode: string } | null
  zohoContactId: string
  zohoContactName: string
  organizationId: string
  status: 'active' | 'inactive'
  notes: string
  createdAt: string
  updatedAt: string
}

export interface ZohoVendorMapping {
  _id: string
  tradeNxtVendorId: { _id: string; companyName: string; vendorCode: string; gstin?: string }
  zohoContactId: string
  zohoContactName: string
  organizationId: string
  status: 'active' | 'inactive'
  notes: string
  createdAt: string
  updatedAt: string
}

export interface InvoiceSyncRecord {
  _id: string
  invoiceNumber: string
  invoiceDate: string
  dueDate: string
  amount: number
  status: string
  customerId?: { _id: string; companyName: string; customerCode: string }
  vendorId?: { _id: string; companyName: string; vendorCode: string }
  items?: Array<{ name: string; quantity: number; unitPrice: number; sku?: string }>
  totals?: { grandTotal?: number; subtotal?: number; taxAmount?: number }
  zohoSync: {
    syncStatus: 'not_synced' | 'ready' | 'syncing' | 'synced' | 'failed' | 'unknown' | 'duplicate'
    zohoDocumentId: string | null
    zohoDocumentNumber: string | null
    lastAttemptAt: string | null
    syncedAt: string | null
    lastError: string | null
    attemptCount: number
    reconciliationRef?: string | null
  } | null
}

export interface Pagination {
  page: number; limit: number; total: number; pages: number
}

export interface ContactStats {
  total: number; active: number; gstRegistered: number; mapped: number; unmapped: number
}

export interface ItemStats {
  total: number; active: number; taxable: number; mapped: number; unmapped: number
}

export interface InvoiceSyncStats {
  total: number; totalInvoices: number; totalBills: number
  synced: number; failed: number; unknown: number; syncing: number
  notSynced: number; pending: number
}

// ─── API ──────────────────────────────────────────────────────────────────────

export const zohoBooksApi = {
  getConnection: () =>
    api.get<{ success: boolean; data: ZohoConnection | null }>('/zoho/connection'),

  testConnection: () =>
    api.post<{ success: boolean; data: ZohoConnection }>('/zoho/connection/test'),

  // ─── Client Master ──────────────────────────────────────────────────────────
  getClientStats: () =>
    api.get<{ success: boolean; data: ContactStats }>('/zoho/clients/stats'),

  getClients: (params?: { page?: number; limit?: number; search?: string; status?: string; currency?: string; gstTreatment?: string }) =>
    api.get<{ success: boolean; data: ZohoContact[]; pagination: Pagination }>('/zoho/clients', { params }),

  syncClients: () =>
    api.post<{ success: boolean; data: { fetched: number; created: number; updated: number; errors: number }; message: string }>('/zoho/clients/sync'),

  getClientById: (id: string) =>
    api.get<{ success: boolean; data: ZohoContact }>(`/zoho/clients/${id}`),

  // ─── Vendor Master ──────────────────────────────────────────────────────────
  getVendorStats: () =>
    api.get<{ success: boolean; data: ContactStats }>('/zoho/vendors/stats'),

  getVendors: (params?: { page?: number; limit?: number; search?: string; status?: string; gstTreatment?: string }) =>
    api.get<{ success: boolean; data: ZohoContact[]; pagination: Pagination }>('/zoho/vendors', { params }),

  syncVendors: () =>
    api.post<{ success: boolean; data: { fetched: number; created: number; updated: number; errors: number }; message: string }>('/zoho/vendors/sync'),

  getVendorById: (id: string) =>
    api.get<{ success: boolean; data: ZohoContact }>(`/zoho/vendors/${id}`),

  // ─── Item Master ────────────────────────────────────────────────────────────
  getItemStats: () =>
    api.get<{ success: boolean; data: ItemStats }>('/zoho/items/stats'),

  getItems: (params?: { page?: number; limit?: number; search?: string; itemType?: string; status?: string; productType?: string }) =>
    api.get<{ success: boolean; data: ZohoItem[]; pagination: Pagination }>('/zoho/items', { params }),

  syncItems: () =>
    api.post<{ success: boolean; data: { fetched: number; upserted: number; errors: number }; message: string }>('/zoho/items/sync'),

  getItemById: (id: string) =>
    api.get<{ success: boolean; data: ZohoItem }>(`/zoho/items/${id}`),

  // ─── Client Mapping ─────────────────────────────────────────────────────────
  getClientMappings: (params?: { page?: number; limit?: number; status?: string; search?: string }) =>
    api.get<{ success: boolean; mappings: ZohoClientMapping[]; total: number; pages: number }>('/zoho/client-mappings', { params }),

  createClientMapping: (data: { tradeNxtClientId: string; tradeNxtBranchId?: string; zohoContactId: string; notes?: string }) =>
    api.post<{ success: boolean; data: ZohoClientMapping }>('/zoho/client-mappings', data),

  updateClientMapping: (id: string, data: { zohoContactId?: string; notes?: string }) =>
    api.put<{ success: boolean; data: ZohoClientMapping }>(`/zoho/client-mappings/${id}`, data),

  removeClientMapping: (id: string) =>
    api.delete<{ success: boolean; message: string }>(`/zoho/client-mappings/${id}`),

  suggestClientMatches: (clientId: string) =>
    api.get<{ success: boolean; data: ZohoContact[] }>(`/zoho/client-mappings/suggestions/${clientId}`),

  getUnmappedClients: (params?: { page?: number; limit?: number; search?: string }) =>
    api.get<{ success: boolean; data: any[]; pagination: Pagination }>('/zoho/client-mappings/unmapped', { params }),

  // ─── Vendor Mapping ─────────────────────────────────────────────────────────
  getVendorMappings: (params?: { page?: number; limit?: number; status?: string }) =>
    api.get<{ success: boolean; mappings: ZohoVendorMapping[]; total: number; pages: number }>('/zoho/vendor-mappings', { params }),

  createVendorMapping: (data: { tradeNxtVendorId: string; zohoContactId: string; notes?: string }) =>
    api.post<{ success: boolean; data: ZohoVendorMapping }>('/zoho/vendor-mappings', data),

  updateVendorMapping: (id: string, data: { zohoContactId?: string; notes?: string }) =>
    api.put<{ success: boolean; data: ZohoVendorMapping }>(`/zoho/vendor-mappings/${id}`, data),

  removeVendorMapping: (id: string) =>
    api.delete<{ success: boolean; message: string }>(`/zoho/vendor-mappings/${id}`),

  suggestVendorMatches: (vendorId: string) =>
    api.get<{ success: boolean; data: ZohoContact[] }>(`/zoho/vendor-mappings/suggestions/${vendorId}`),

  getUnmappedVendors: (params?: { page?: number; limit?: number; search?: string }) =>
    api.get<{ success: boolean; data: any[]; pagination: Pagination }>('/zoho/vendor-mappings/unmapped', { params }),

  // ─── Product Mapping ─────────────────────────────────────────────────────────
  getProductMappings: (params?: { page?: number; limit?: number; search?: string; filter?: 'all' | 'mapped' | 'unmapped' }) =>
    api.get<{ success: boolean; mappings: any[]; total: number; pages: number }>('/zoho/product-mappings', { params }),

  getProductMappingStats: () =>
    api.get<{ success: boolean; data: { totalProducts: number; totalZohoItems: number; mappedProducts: number; unmappedProducts: number } }>('/zoho/product-mappings/stats'),

  createProductMapping: (data: { tradeNxtProductId: string; zohoItemId: string; notes?: string }) =>
    api.post<{ success: boolean; data: any }>('/zoho/product-mappings', data),

  updateProductMapping: (id: string, data: { zohoItemId?: string; notes?: string }) =>
    api.put<{ success: boolean; data: any }>(`/zoho/product-mappings/${id}`, data),

  removeProductMapping: (id: string) =>
    api.delete<{ success: boolean; message: string }>(`/zoho/product-mappings/${id}`),

  suggestZohoItemsForProduct: (productId: string) =>
    api.get<{ success: boolean; data: ZohoItem[] }>(`/zoho/product-mappings/suggestions/${productId}`),

  searchTradeNxtProducts: (params?: { search?: string; page?: number; limit?: number }) =>
    api.get<{ success: boolean; data: any[]; pagination: Pagination }>('/zoho/product-mappings/products/search', { params }),

  // ─── Invoice Sync ────────────────────────────────────────────────────────────
  getInvoiceSyncStats: () =>
    api.get<{ success: boolean; data: InvoiceSyncStats }>('/zoho/invoice-sync/stats'),

  getCustomerInvoices: (params?: { page?: number; limit?: number; syncStatus?: string; search?: string; startDate?: string; endDate?: string }) =>
    api.get<{ success: boolean; invoices: InvoiceSyncRecord[]; total: number; pages: number }>('/zoho/invoice-sync/customer-invoices', { params }),

  getVendorBills: (params?: { page?: number; limit?: number; syncStatus?: string; search?: string; startDate?: string; endDate?: string }) =>
    api.get<{ success: boolean; invoices: InvoiceSyncRecord[]; total: number; pages: number }>('/zoho/invoice-sync/vendor-bills', { params }),

  syncCustomerInvoice: (id: string) =>
    api.post<{ success: boolean; data: any }>(`/zoho/invoice-sync/customer-invoices/${id}/sync`),

  syncVendorBill: (id: string) =>
    api.post<{ success: boolean; data: any }>(`/zoho/invoice-sync/vendor-bills/${id}/sync`),

  getSyncHistory: (id: string) =>
    api.get<{ success: boolean; data: any[] }>(`/zoho/invoice-sync/${id}/history`),
}

// ─── Shared UI helpers ────────────────────────────────────────────────────────

export const SYNC_STATUS_COLORS: Record<string, string> = {
  synced:     'bg-emerald-50 text-emerald-700',
  not_synced: 'bg-gray-100 text-gray-500',
  ready:      'bg-blue-50 text-blue-700',
  syncing:    'bg-amber-50 text-amber-700',
  failed:     'bg-red-50 text-red-700',
  unknown:    'bg-orange-50 text-orange-700',
  duplicate:  'bg-violet-50 text-violet-700',
}

export const SYNC_STATUS_LABELS: Record<string, string> = {
  synced:     'Synced',
  not_synced: 'Not Synced',
  ready:      'Ready',
  syncing:    'Syncing…',
  failed:     'Failed',
  unknown:    'Unknown',
  duplicate:  'Duplicate',
}

export function fmtDate(d: string | null | undefined) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

export function fmtDateTime(d: string | null | undefined) {
  if (!d) return '—'
  return new Date(d).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })
}

export function fmtCurrency(amount: number | null | undefined, code = 'INR') {
  if (amount == null) return '—'
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: code, maximumFractionDigits: 2 }).format(amount)
}

export function fmtRate(r: string | null | undefined) {
  if (r == null) return '—'
  const n = parseFloat(r)
  if (isNaN(n)) return '—'
  return `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export function primaryContact(c: ZohoContact) {
  if (!c.contactPersons?.length) return null
  return c.contactPersons.find(p => p.isPrimaryContact) || c.contactPersons[0]
}

// Indian state code to name mapping
const IN_STATE_CODES: Record<string, string> = {
  AN: 'Andaman & Nicobar', AP: 'Andhra Pradesh', AR: 'Arunachal Pradesh',
  AS: 'Assam', BR: 'Bihar', CH: 'Chandigarh', CG: 'Chhattisgarh',
  DN: 'Dadra & Nagar Haveli', DD: 'Daman & Diu', DL: 'Delhi',
  GA: 'Goa', GJ: 'Gujarat', HR: 'Haryana', HP: 'Himachal Pradesh',
  JK: 'Jammu & Kashmir', JH: 'Jharkhand', KA: 'Karnataka', KL: 'Kerala',
  LA: 'Ladakh', LD: 'Lakshadweep', MP: 'Madhya Pradesh', MH: 'Maharashtra',
  MN: 'Manipur', ML: 'Meghalaya', MZ: 'Mizoram', NL: 'Nagaland',
  OD: 'Odisha', OR: 'Odisha', PY: 'Puducherry', PB: 'Punjab',
  RJ: 'Rajasthan', SK: 'Sikkim', TN: 'Tamil Nadu', TS: 'Telangana',
  TR: 'Tripura', UP: 'Uttar Pradesh', UK: 'Uttarakhand', WB: 'West Bengal',
}

export function expandStateCode(code: string): string {
  if (!code) return ''
  return IN_STATE_CODES[code.toUpperCase()] || code
}
