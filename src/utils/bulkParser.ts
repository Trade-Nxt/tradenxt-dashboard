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

function buildLocation(row: Record<string, any>, companyName: string, isHQ: boolean): BulkLocationEntry {
  const rawName = String(row.location_name || '').trim()
  const defaultName = companyName ? `${companyName} ${isHQ ? 'Headquarters' : 'Branch'}` : ''
  const rawType = String(row.location_type || '').trim().toLowerCase()
  const locType: 'plant' | 'warehouse' | 'office' =
    rawType === 'plant' ? 'plant' : rawType === 'warehouse' ? 'warehouse' : 'office'
  const budget = parseFloat(String(row.loc_monthly_budget || '').trim())
  return {
    name: rawName || defaultName,
    type: locType,
    address: {
      street: String(row.loc_street || '').trim(),
      city: String(row.loc_city || '').trim(),
      state: String(row.loc_state || '').trim(),
      pincode: String(row.loc_pincode || '').trim()
    },
    ...(budget > 0 ? { monthlyBudget: budget } : {}),
    isActive: true
  }
}

function buildUser(row: Record<string, any>): BulkUserEntry {
  const rawRole = String(row.user_role || '').trim()
  const role: 'central_admin' | 'branch_admin' =
    rawRole === 'central_admin' ? 'central_admin' : 'branch_admin'
  return {
    firstName: String(row.user_first_name || '').trim(),
    lastName: String(row.user_last_name || '').trim(),
    email: String(row.user_email || '').trim(),
    phone: String(row.user_phone || '').trim(),
    password: String(row.user_password || '').trim(),
    role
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

  if (!c.companyName) errors.push('company_name is required')
  if (!c.contactDetails.primaryContact) errors.push('primary_contact is required')
  if (!EMAIL_REGEX.test(c.contactDetails.email)) errors.push('email is invalid')
  const digits = c.contactDetails.phone.replace(/\D/g, '')
  if (digits.length < 10) errors.push('phone must be 10 digits')

  if (c.customerType === 'branch' && !c.parentCompanyName)
    errors.push('parent_company_name is required for branch type')

  // Bill To address
  if (!c.billToAddress.addressLine1) errors.push('bill_to_address_line1 is required')
  if (!c.billToAddress.city) errors.push('bill_to_city is required')
  if (!c.billToAddress.state) errors.push('bill_to_state is required')
  if (!c.billToAddress.pincode) errors.push('bill_to_pincode is required')

  // Ship To address
  if (!c.shipToAddress.addressLine1) errors.push('ship_to_address_line1 is required')
  if (!c.shipToAddress.city) errors.push('ship_to_city is required')
  if (!c.shipToAddress.state) errors.push('ship_to_state is required')
  if (!c.shipToAddress.pincode) errors.push('ship_to_pincode is required')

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
      if (!l.address.street) errors.push(`location[${i}] loc_street is required`)
      if (!l.address.city) errors.push(`location[${i}] loc_city is required`)
      if (!l.address.state) errors.push(`location[${i}] loc_state is required`)
      if (!l.address.pincode) errors.push(`location[${i}] loc_pincode is required`)
    })
  }

  if (c.users.length < 1) {
    errors.push('at least one user is required')
  } else {
    c.users.forEach((u, i) => {
      if (!u.firstName) errors.push(`user[${i}] user_first_name is required`)
      if (!u.lastName) errors.push(`user[${i}] user_last_name is required`)
      if (!EMAIL_REGEX.test(u.email)) errors.push(`user[${i}] user_email is invalid`)
      if (u.phone && u.phone.replace(/\D/g, '').length < 10) errors.push(`user[${i}] user_phone must be 10 digits`)
      // password is optional — blank means server will auto-generate
      if (u.password && u.password.length < 8) errors.push(`user[${i}] password must be at least 8 characters`)
      if (!['central_admin', 'branch_admin'].includes(u.role))
        errors.push(`user[${i}] role must be central_admin or branch_admin`)
    })
  }

  return errors
}

export function parseSheetRows(rows: Record<string, any>[]): ParsedBulkData {
  const customers: BulkCustomerPayload[] = []
  const validationErrors: RowValidationError[] = []

  type CustomerDraft = { rowIndex: number; payload: BulkCustomerPayload }
  const drafts: CustomerDraft[] = []
  let current: CustomerDraft | null = null

  rows.forEach((row, idx) => {
    // Skip the notes row (row index 1 in the sheet = idx 0 here since sheet_to_json skips header)
    // Detect it by checking if company_name is a known notes hint
    const companyName = String(row.company_name || '').trim()
    if (companyName === 'Required' || companyName === 'Optional') return
    const isMainRow = companyName !== ''

    if (isMainRow) {
      const rawType = String(row.customer_type || '').trim().toLowerCase()
      const customerType: 'main_admin' | 'branch' = rawType === 'branch' ? 'branch' : 'main_admin'
      const isHQ = customerType !== 'branch'

      const gstNumbers: GSTEntry[] = []
      if (String(row.gst_number || '').trim()) gstNumbers.push(buildGST(row))

      const locations: BulkLocationEntry[] = []
      if (String(row.loc_street || '').trim()) locations.push(buildLocation(row, companyName, isHQ))

      const users: BulkUserEntry[] = []
      if (String(row.user_email || '').trim()) users.push(buildUser(row))

      const accessModesRaw = String(row.access_modes || '').trim()
      const accessModes = accessModesRaw
        ? accessModesRaw.split(',').map((s: string) => s.trim()).filter(Boolean)
        : ['web']

      const billTo = {
        addressLine1: String(row.bill_to_address_line1 || '').trim(),
        addressLine2: String(row.bill_to_address_line2 || '').trim(),
        city: String(row.bill_to_city || '').trim(),
        state: String(row.bill_to_state || '').trim(),
        pincode: String(row.bill_to_pincode || '').trim(),
        country: 'India'
      }

      // Ship To — default to Bill To if not provided
      const shipLine1 = String(row.ship_to_address_line1 || '').trim()
      const shipTo = {
        addressLine1: shipLine1 || billTo.addressLine1,
        addressLine2: String(row.ship_to_address_line2 || '').trim() || billTo.addressLine2,
        city: String(row.ship_to_city || '').trim() || billTo.city,
        state: String(row.ship_to_state || '').trim() || billTo.state,
        pincode: String(row.ship_to_pincode || '').trim() || billTo.pincode,
        country: 'India'
      }

      const payload: BulkCustomerPayload = {
        companyName,
        customerType,
        parentCompanyName: customerType === 'branch' ? String(row.parent_company_name || '').trim() : undefined,
        branchName: customerType === 'branch' ? String(row.branch_name || '').trim() || undefined : undefined,
        panNumber: String(row.pan_number || '').trim(),
        gstNumber: gstNumbers[0]?.number || '',
        gstNumbers,
        contactDetails: {
          primaryContact: String(row.primary_contact || '').trim(),
          email: String(row.email || '').trim(),
          phone: String(row.phone || '').trim(),
          alternatePhone: String(row.alternate_phone || '').trim()
        },
        billToAddress: billTo,
        shipToAddress: shipTo,
        addresses: {
          billing: {
            street: billTo.addressLine1,
            city: billTo.city,
            state: billTo.state,
            pincode: billTo.pincode,
            country: 'India'
          },
          shipping: []
        },
        locations,
        settings: {
          accessModes,
          paymentTerms: String(row.payment_terms || 'net_30').trim(),
          approvalRequired: true
        },
        users
      }

      current = { rowIndex: idx + 2, payload }
      drafts.push(current)
    } else {
      if (!current) return
      const isHQ = current.payload.customerType !== 'branch'
      if (String(row.gst_number || '').trim()) current.payload.gstNumbers.push(buildGST(row))
      if (String(row.loc_street || '').trim()) current.payload.locations.push(buildLocation(row, current.payload.companyName, isHQ))
      if (String(row.user_email || '').trim()) current.payload.users.push(buildUser(row))
    }
  })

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
