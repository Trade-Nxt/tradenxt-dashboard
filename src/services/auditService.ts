import { api } from './api'
import * as XLSX from 'xlsx'

export interface AuditLog {
  _id: string
  customerId: { _id: string; companyName: string; customerCode: string; clientHandle: string } | null
  branchId: { _id: string; branchName: string; branchCode: string; companyName: string } | null
  actorId: string | null
  actorName: string
  actorRole: string
  actorEmail: string | null
  category: string
  action: string
  description: string
  entityType: string | null
  entityId: string | null
  entityRef: string | null
  metadata: Record<string, any> | null
  ipAddress: string | null
  status: 'success' | 'failed'
  errorMessage: string | null
  createdAt: string
}

export interface AuditFilters {
  customerId?: string
  branchId?: string
  category?: string
  action?: string
  startDate?: string
  endDate?: string
  search?: string
  status?: string
  page?: number
  limit?: number
}

export interface AuditClient {
  _id: string
  companyName: string
  customerCode: string
  clientHandle: string
}

export interface AuditBranch {
  _id: string
  companyName: string
  branchName: string
  branchCode: string
  parentCustomerId: string
}

export const auditApi = {
  getLogs: (filters: AuditFilters) =>
    api.get<{ success: boolean; logs: AuditLog[]; total: number; page: number; limit: number; totalPages: number }>(
      '/audit-logs',
      { params: filters }
    ),

  getClients: () =>
    api.get<{ success: boolean; clients: AuditClient[]; branches: AuditBranch[] }>('/audit-logs/clients'),
}

export const AUDIT_CATEGORIES = [
  { value: '', label: 'All Categories' },
  { value: 'auth', label: 'Authentication' },
  { value: 'user', label: 'User Management' },
  { value: 'customer', label: 'Customer' },
  { value: 'branch', label: 'Branch' },
  { value: 'order', label: 'Orders' },
  { value: 'invoice', label: 'Invoices' },
  { value: 'payment', label: 'Payments' },
  { value: 'rate_card', label: 'Rate Cards' },
  { value: 'budget', label: 'Budget' },
  { value: 'transaction', label: 'Transactions' },
  { value: 'approval', label: 'Approvals' },
  { value: 'vendor', label: 'Vendor' },
]

export const CATEGORY_COLORS: Record<string, string> = {
  auth:        'bg-blue-100 text-blue-800',
  user:        'bg-purple-100 text-purple-800',
  customer:    'bg-indigo-100 text-indigo-800',
  branch:      'bg-cyan-100 text-cyan-800',
  order:       'bg-orange-100 text-orange-800',
  invoice:     'bg-yellow-100 text-yellow-800',
  payment:     'bg-green-100 text-green-800',
  rate_card:   'bg-pink-100 text-pink-800',
  budget:      'bg-red-100 text-red-800',
  transaction: 'bg-teal-100 text-teal-800',
  approval:    'bg-violet-100 text-violet-800',
  vendor:      'bg-gray-100 text-gray-800',
}

export function exportAuditLogsToExcel(logs: AuditLog[], filters: AuditFilters) {
  const formatBranch = (log: AuditLog) => {
    if (!log.branchId) return 'HQ'
    return log.branchId.branchName || log.branchId.companyName || 'HQ'
  }

  const formatIp = (ip: string | null) => {
    if (!ip) return '—'
    // Strip IPv4-mapped IPv6 prefix ::ffff:
    return ip.replace(/^::ffff:/, '')
  }

  const formatMetadata = (meta: Record<string, any> | null) => {
    if (!meta) return '—'
    const { changedFields, ...rest } = meta
    const parts: string[] = []
    if (changedFields?.length) parts.push(`fields: ${changedFields.join(', ')}`)
    Object.entries(rest).forEach(([k, v]) => parts.push(`${k}: ${v}`))
    return parts.join(' | ') || '—'
  }

  const rows = logs.map(log => ({
    'Timestamp': new Date(log.createdAt).toLocaleString('en-IN'),
    'Client': log.customerId?.companyName || '—',
    'Branch': formatBranch(log),
    'Actor': log.actorName,
    'Actor Role': log.actorRole.replace(/_/g, ' '),
    'Actor Email': log.actorEmail || '—',
    'Category': log.category,
    'Action': log.action,
    'Description': log.description,
    'Entity Type': log.entityType || '—',
    'Entity Ref': log.entityRef || '—',
    'Status': log.status,
    'Error': log.errorMessage || '—',
    'IP Address': formatIp(log.ipAddress),
    'Metadata': formatMetadata(log.metadata),
  }))

  const ws = XLSX.utils.json_to_sheet(rows)

  // Column widths
  ws['!cols'] = [
    { wch: 22 }, { wch: 25 }, { wch: 20 }, { wch: 22 }, { wch: 15 },
    { wch: 28 }, { wch: 14 }, { wch: 28 }, { wch: 60 }, { wch: 14 },
    { wch: 20 }, { wch: 10 }, { wch: 30 }, { wch: 16 }, { wch: 40 },
  ]

  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Audit Logs')

  // Build filename with active filters
  const parts = ['audit-log']
  if (filters.customerId) parts.push('client')
  if (filters.branchId) parts.push('branch')
  if (filters.category) parts.push(filters.category)
  if (filters.startDate) parts.push(filters.startDate)
  if (filters.endDate) parts.push(`to-${filters.endDate}`)
  parts.push(new Date().toISOString().slice(0, 10))

  XLSX.writeFile(wb, `${parts.join('_')}.xlsx`)
}
