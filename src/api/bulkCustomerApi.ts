export type GSTEntry = { number: string; state: string }

export type BulkLocationEntry = {
  name: string
  type: 'plant' | 'warehouse' | 'office'
  address: { street: string; city: string; state: string; pincode: string }
  monthlyBudget?: number
  budgetPeriod?: 'monthly' | 'quarterly'
  isActive: true
}

export type BulkUserEntry = {
  firstName: string
  lastName: string
  email: string
  phone: string
  password: string
  role: 'central_admin' | 'branch_admin'
}

export type BulkCustomerPayload = {
  companyName: string
  customerType: 'main_admin' | 'branch'
  parentCompanyName?: string          // resolved to parentCustomerId server-side
  branchName?: string
  panNumber: string
  gstNumber?: string                  // primary GST (first entry)
  gstNumbers: GSTEntry[]
  contactDetails: { primaryContact: string; email: string; phone: string; alternatePhone: string }
  billToAddress: { addressLine1: string; addressLine2: string; city: string; state: string; pincode: string; country: string }
  shipToAddress: { addressLine1: string; addressLine2: string; city: string; state: string; pincode: string; country: string }
  // legacy compat
  addresses: {
    billing: { street: string; city: string; state: string; pincode: string; country: string }
    shipping: []
  }
  locations: BulkLocationEntry[]
  settings: {
    accessModes: string[]
    paymentTerms: string
    approvalRequired: true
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
  : (import.meta.env.VITE_API_URL || '/api/v1')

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
  if (!res.ok) throw new Error(data.error || 'Bulk upload failed')
  return data as BulkUploadResult
}
