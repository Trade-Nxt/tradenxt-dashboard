export type GSTEntry = { number: string; state: string }

export type BulkLocationEntry = {
  name: string
  type: string
  address: { street: string; city: string; state: string; pincode: string }
  monthlyBudget: number
  budgetPeriod: string
}

export type BulkUserEntry = {
  firstName: string
  lastName: string
  email: string
  password: string
  role: string
  locationAccess: string[]
}

export type BulkCustomerPayload = {
  companyName: string
  panNumber: string
  gstNumbers: GSTEntry[]
  contactDetails: { primaryContact: string; email: string; phone: string; alternatePhone: string }
  addresses: {
    billing: { street: string; city: string; state: string; pincode: string; country: string }
    shipping: []
  }
  locations: BulkLocationEntry[]
  settings: {
    accessModes: string[]
    paymentTerms: string
    approvalRequired: boolean
    maxOrderValue: number
    autoApprovalLimit: number
  }
  users: BulkUserEntry[]
}

export type BulkResultEntry = {
  companyName: string
  status: 'success' | 'error'
  customerCode?: string
  customerId?: string
  usersCreated?: number
  reason?: string
}

export type BulkUploadResult = {
  total: number
  created: number
  failed: number
  results: BulkResultEntry[]
}

const API_BASE = import.meta.env.DEV
  ? '/api/v1'
  : (import.meta.env.VITE_API_URL || 'https://tradenxt-server.azurewebsites.net/api/v1')

export async function bulkCreateCustomers(customers: BulkCustomerPayload[]): Promise<BulkUploadResult> {
  const token = localStorage.getItem('adminToken')
  const res = await fetch(`${API_BASE}/customers/bulk`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: JSON.stringify({ customers })
  })
  const data = await res.json()
  if (!res.ok) {
    throw new Error(data.error || 'Bulk upload failed')
  }
  return data as BulkUploadResult
}
