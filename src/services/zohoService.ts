import { api } from './api'

export interface ZohoSyncLog {
  _id: string
  entityType: 'customer' | 'vendor' | 'client_invoice' | 'vendor_bill'
  entityId: string
  entityRef: string
  zohoEntityType: 'contact' | 'invoice' | 'bill'
  zohoId: string | null
  status: 'pending' | 'synced' | 'failed' | 'skipped'
  errorMessage: string | null
  attemptCount: number
  lastAttemptAt: string | null
  syncedAt: string | null
  runId: string | null
  createdAt: string
  updatedAt: string
}

export interface ZohoSyncStats {
  byStatus: Record<string, number>
  byEntity: Record<string, Record<string, number>>
  pendingInQueue: {
    customers: number
    vendors: number
    clientInvoices: number
    vendorBills: number
    total: number
  }
}

export const zohoApi = {
  getLogs: (params?: { entityType?: string; status?: string; search?: string; page?: number; limit?: number }) =>
    api.get<{ success: boolean; data: ZohoSyncLog[]; pagination: { page: number; limit: number; total: number; pages: number } }>(
      '/zoho/sync-logs', { params }
    ),

  getStats: () =>
    api.get<{ success: boolean; data: ZohoSyncStats }>('/zoho/stats'),

  triggerSync: () =>
    api.post<{ success: boolean; message: string }>('/zoho/trigger-sync'),

  getLogById: (id: string) =>
    api.get<{ success: boolean; data: ZohoSyncLog }>(`/zoho/sync-logs/${id}`),
}

export const ENTITY_TYPE_LABELS: Record<string, string> = {
  customer: 'Client Master',
  vendor: 'Vendor Master',
  client_invoice: 'Client Invoice',
  vendor_bill: 'Vendor Bill',
}

export const ENTITY_TYPE_COLORS: Record<string, string> = {
  customer: 'bg-indigo-100 text-indigo-700',
  vendor: 'bg-purple-100 text-purple-700',
  client_invoice: 'bg-yellow-100 text-yellow-700',
  vendor_bill: 'bg-orange-100 text-orange-700',
}

export const STATUS_COLORS: Record<string, string> = {
  synced: 'bg-green-100 text-green-700',
  pending: 'bg-blue-100 text-blue-700',
  failed: 'bg-red-100 text-red-700',
  skipped: 'bg-gray-100 text-gray-500',
}
