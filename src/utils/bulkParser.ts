import type { BulkCustomerPayload, BulkLocationEntry, BulkUserEntry, GSTEntry } from '../api/bulkCustomerApi'

export type RowValidationError = {
  rowIndex: number
  companyName: string
  errors: string[]
}

export type ParsedBulkData = {
  customers: BulkCustomerPayload[]
  validationErrors: RowValidationError[]
}

const GST_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function buildLocation(row: Record<string, any>): BulkLocationEntry {
  return {
    name: String(row.location_name || '').trim(),
    type: String(row.location_type || '').trim(),
    address: {
      street: String(row.loc_street || '').trim(),
      city: String(row.loc_city || '').trim(),
      state: String(row.loc_state || '').trim(),
      pincode: String(row.loc_pincode || '').trim()
    },
    monthlyBudget: Number(row.budget_amount) || 0,
    budgetPeriod: String(row.budget_period || 'monthly').trim()
  }
}

function buildUser(row: Record<string, any>): BulkUserEntry {
  const locationAccess = row.location_access
    ? String(row.location_access).split(',').map((s: string) => s.trim()).filter(Boolean)
    : []
  return {
    firstName: String(row.user_first_name || '').trim(),
    lastName: String(row.user_last_name || '').trim(),
    email: String(row.user_email || '').trim(),
    password: String(row.user_password || '').trim(),
    role: String(row.user_role || '').trim(),
    locationAccess
  }
}

function buildGST(row: Record<string, any>): GSTEntry {
  return {
    number: String(row.gst_number || '').trim(),
    state: String(row.gst_state || '').trim()
  }
}

function validateCustomer(c: BulkCustomerPayload, rowIndex: number): string[] {
  const errors: string[] = []

  if (!c.companyName) errors.push('companyName is required')
  if (!c.contactDetails.primaryContact) errors.push('primary_contact is required')
  if (!EMAIL_REGEX.test(c.contactDetails.email)) errors.push('email is invalid')
  const digits = c.contactDetails.phone.replace(/\D/g, '')
  if (digits.length < 10) errors.push('phone must be at least 10 digits')

  if (!c.addresses.billing.street) errors.push('billing_street is required')
  if (!c.addresses.billing.city) errors.push('billing_city is required')
  if (!c.addresses.billing.state) errors.push('billing_state is required')
  if (!c.addresses.billing.pincode) errors.push('billing_pincode is required')

  if (c.gstNumbers.length < 1) {
    errors.push('at least one gst_number is required')
  } else {
    c.gstNumbers.forEach((g, i) => {
      if (!GST_REGEX.test(g.number)) errors.push(`gst_number[${i}] "${g.number}" is invalid`)
    })
  }

  if (c.locations.length < 1) {
    errors.push('at least one location is required')
  } else {
    c.locations.forEach((l, i) => {
      if (!l.name) errors.push(`location[${i}] name is required`)
      if (!['plant', 'warehouse', 'office'].includes(l.type)) errors.push(`location[${i}] type must be plant/warehouse/office`)
      if (!l.address.street) errors.push(`location[${i}] loc_street is required`)
      if (!l.address.city) errors.push(`location[${i}] loc_city is required`)
      if (!l.address.state) errors.push(`location[${i}] loc_state is required`)
      if (!l.address.pincode) errors.push(`location[${i}] loc_pincode is required`)
      if (!l.monthlyBudget && l.monthlyBudget !== 0) errors.push(`location[${i}] budget_amount is required`)
      if (!['monthly', 'quarterly'].includes(l.budgetPeriod)) errors.push(`location[${i}] budget_period must be monthly/quarterly`)
    })
  }

  if (c.users.length < 1) {
    errors.push('at least one user is required')
  } else {
    c.users.forEach((u, i) => {
      if (!u.firstName) errors.push(`user[${i}] user_first_name is required`)
      if (!u.lastName) errors.push(`user[${i}] user_last_name is required`)
      if (!u.email) errors.push(`user[${i}] user_email is required`)
      if (!u.password) errors.push(`user[${i}] user_password is required`)
      else if (u.password.length < 8) errors.push(`user[${i}] password must be at least 8 characters`)
      if (!['central_admin', 'branch_admin'].includes(u.role)) errors.push(`user[${i}] role must be central_admin/branch_admin`)
    })
  }

  return errors
}

export function parseSheetRows(rows: Record<string, any>[]): ParsedBulkData {
  const customers: BulkCustomerPayload[] = []
  const validationErrors: RowValidationError[] = []

  // Group rows into customer buckets
  type CustomerDraft = { rowIndex: number; payload: BulkCustomerPayload }
  const drafts: CustomerDraft[] = []
  let current: CustomerDraft | null = null

  rows.forEach((row, idx) => {
    const companyName = String(row.company_name || '').trim()
    const isMainRow = companyName !== ''

    if (isMainRow) {
      const gstNumbers: GSTEntry[] = []
      if (String(row.gst_number || '').trim()) gstNumbers.push(buildGST(row))

      const locations: BulkLocationEntry[] = []
      if (String(row.location_name || '').trim()) locations.push(buildLocation(row))

      const users: BulkUserEntry[] = []
      if (String(row.user_email || '').trim()) users.push(buildUser(row))

      const accessModesRaw = String(row.access_modes || '').trim()
      const accessModes = accessModesRaw
        ? accessModesRaw.split(',').map((s: string) => s.trim()).filter(Boolean)
        : ['web']

      const payload: BulkCustomerPayload = {
        companyName,
        panNumber: String(row.pan_number || '').trim(),
        gstNumbers,
        contactDetails: {
          primaryContact: String(row.primary_contact || '').trim(),
          email: String(row.email || '').trim(),
          phone: String(row.phone || '').trim(),
          alternatePhone: String(row.alternate_phone || '').trim()
        },
        addresses: {
          billing: {
            street: String(row.billing_street || '').trim(),
            city: String(row.billing_city || '').trim(),
            state: String(row.billing_state || '').trim(),
            pincode: String(row.billing_pincode || '').trim(),
            country: 'India'
          },
          shipping: []
        },
        locations,
        settings: {
          accessModes,
          paymentTerms: String(row.payment_terms || 'net_30').trim(),
          approvalRequired: row.require_approval === 'true' || row.require_approval === true,
          maxOrderValue: Number(row.max_order_value) || 1000000,
          autoApprovalLimit: Number(row.auto_approval_limit) || 50000
        },
        users
      }

      current = { rowIndex: idx + 2, payload } // +2 because row 1 is header
      drafts.push(current)
    } else {
      // Extra row — append to current customer
      if (!current) return

      if (String(row.gst_number || '').trim()) {
        current.payload.gstNumbers.push(buildGST(row))
      }
      if (String(row.location_name || '').trim()) {
        current.payload.locations.push(buildLocation(row))
      }
      if (String(row.user_email || '').trim()) {
        current.payload.users.push(buildUser(row))
      }
    }
  })

  // Validate each draft
  drafts.forEach(({ rowIndex, payload }) => {
    const errors = validateCustomer(payload, rowIndex)
    if (errors.length > 0) {
      validationErrors.push({ rowIndex, companyName: payload.companyName || 'Unknown', errors })
    } else {
      customers.push(payload)
    }
  })

  return { customers, validationErrors }
}
