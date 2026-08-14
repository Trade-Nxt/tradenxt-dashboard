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
const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/

function str(val: any): string {
  return String(val ?? '').trim()
}

function buildLocation(row: Record<string, any>, companyName: string, isHQ: boolean): BulkLocationEntry {
  const rawName = str(row.location_name)
  const defaultName = companyName ? `${companyName} ${isHQ ? 'Headquarters' : 'Branch'}` : ''
  const rawType = str(row.location_type).toLowerCase()
  const locType: 'plant' | 'warehouse' | 'office' =
    rawType === 'plant' ? 'plant' : rawType === 'warehouse' ? 'warehouse' : 'office'
  const budget = parseFloat(str(row.loc_monthly_budget))
  const rawPeriod = str(row.loc_budget_period).toLowerCase()
  const budgetPeriod: 'monthly' | 'quarterly' = rawPeriod === 'quarterly' ? 'quarterly' : 'monthly'
  return {
    name: rawName || defaultName,
    type: locType,
    address: {
      street: str(row.loc_street),
      city: str(row.loc_city),
      state: str(row.loc_state),
      pincode: str(row.loc_pincode)
    },
    ...(budget > 0 ? { monthlyBudget: budget, budgetPeriod } : {}),
    isActive: true
  }
}

function buildUser(row: Record<string, any>): BulkUserEntry {
  const rawRole = str(row.user_role)
  const role: 'central_admin' | 'branch_admin' =
    rawRole === 'central_admin' ? 'central_admin' : 'branch_admin'
  return {
    firstName: str(row.user_first_name),
    lastName: str(row.user_last_name),
    email: str(row.user_email),
    phone: str(row.user_phone),
    password: str(row.user_password),
    role
  }
}

function buildGST(row: Record<string, any>): GSTEntry {
  return {
    number: str(row.gst_number).toUpperCase(),
    state: str(row.gst_state)
  }
}

function validateCustomer(c: BulkCustomerPayload): string[] {
  const errors: string[] = []

  if (!c.companyName) errors.push('company_name is required')
  if (!c.contactDetails.primaryContact) errors.push('primary_contact is required')
  if (!EMAIL_REGEX.test(c.contactDetails.email)) errors.push('email is invalid')
  const digits = c.contactDetails.phone.replace(/\D/g, '')
  if (digits.length < 10) errors.push('phone must be 10 digits')
  if (c.contactDetails.alternatePhone) {
    const altDigits = c.contactDetails.alternatePhone.replace(/\D/g, '')
    if (altDigits.length > 0 && altDigits.length < 10) errors.push('alternate_phone must be 10 digits')
  }

  if (!c.panNumber) errors.push('pan_number is required')
  else if (!PAN_REGEX.test(c.panNumber.toUpperCase()))
    errors.push('pan_number format is invalid (e.g. AAAAA0000A)')

  if (c.customerType === 'branch' && !c.parentCompanyName)
    errors.push('parent_company_name is required for branch type')

  // Bill To address
  if (!c.billToAddress.addressLine1) errors.push('bill_to_address_line1 is required')
  if (!c.billToAddress.city) errors.push('bill_to_city is required')
  if (!c.billToAddress.state) errors.push('bill_to_state is required')
  if (!c.billToAddress.pincode) errors.push('bill_to_pincode is required')
  else if (!/^[1-9][0-9]{5}$/.test(c.billToAddress.pincode)) errors.push('bill_to_pincode must be a valid 6-digit number')

  // Ship To address (auto-copied from Bill To in parser, so always present)
  if (!c.shipToAddress.addressLine1) errors.push('ship_to_address_line1 is required')
  if (!c.shipToAddress.city) errors.push('ship_to_city is required')
  if (!c.shipToAddress.state) errors.push('ship_to_state is required')
  if (!c.shipToAddress.pincode) errors.push('ship_to_pincode is required')

  if (c.gstNumbers.length < 1) {
    errors.push('at least one gst_number is required')
  } else {
    c.gstNumbers.forEach((g, i) => {
      if (!GST_REGEX.test(g.number)) errors.push(`gst_number[${i}] "${g.number}" is invalid (must be 15-char GSTIN)`)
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
      else if (!/^[1-9][0-9]{5}$/.test(l.address.pincode)) errors.push(`location[${i}] loc_pincode must be a valid 6-digit number`)
    })
  }

  if (c.users.length < 1) {
    errors.push('at least one user is required')
  } else {
    c.users.forEach((u, i) => {
      if (!u.firstName) errors.push(`user[${i}] user_first_name is required`)
      if (!u.lastName) errors.push(`user[${i}] user_last_name is required`)
      if (!EMAIL_REGEX.test(u.email)) errors.push(`user[${i}] user_email is invalid`)
      if (u.phone && u.phone.replace(/\D/g, '').length > 0 && u.phone.replace(/\D/g, '').length < 10)
        errors.push(`user[${i}] user_phone must be 10 digits`)
      if (u.password && u.password.length < 8) errors.push(`user[${i}] password must be at least 8 characters`)
      if (!['central_admin', 'branch_admin'].includes(u.role))
        errors.push(`user[${i}] user_role must be central_admin or branch_admin`)
    })
  }

  return errors
}

// Notes row hint values — used to skip the notes row when parsing
const NOTES_HINTS = new Set(['Required', 'Optional', 'Required — main_admin or branch', 'main_admin or branch'])

export function parseSheetRows(rows: Record<string, any>[]): ParsedBulkData {
  const customers: BulkCustomerPayload[] = []
  const validationErrors: RowValidationError[] = []

  type CustomerDraft = { rowIndex: number; payload: BulkCustomerPayload }
  const drafts: CustomerDraft[] = []
  let current: CustomerDraft | null = null

  rows.forEach((row, idx) => {
    const companyName = str(row.company_name)

    // Skip the notes row — detect by known hint values in company_name column
    if (NOTES_HINTS.has(companyName)) return

    const isMainRow = companyName !== ''

    if (isMainRow) {
      const rawType = str(row.customer_type).toLowerCase()
      const customerType: 'main_admin' | 'branch' = rawType === 'branch' ? 'branch' : 'main_admin'
      const isHQ = customerType !== 'branch'

      const gstNumbers: GSTEntry[] = []
      if (str(row.gst_number)) gstNumbers.push(buildGST(row))

      const locations: BulkLocationEntry[] = []
      if (str(row.loc_street)) locations.push(buildLocation(row, companyName, isHQ))

      const users: BulkUserEntry[] = []
      if (str(row.user_email)) users.push(buildUser(row))

      const accessModesRaw = str(row.access_modes)
      const accessModes = accessModesRaw
        ? accessModesRaw.split(',').map((s: string) => s.trim()).filter(Boolean)
        : ['web']

      const billTo = {
        addressLine1: str(row.bill_to_address_line1),
        addressLine2: str(row.bill_to_address_line2),
        city: str(row.bill_to_city),
        state: str(row.bill_to_state),
        pincode: str(row.bill_to_pincode),
        country: 'India'
      }

      // Ship To — default to Bill To if not provided
      const shipLine1 = str(row.ship_to_address_line1)
      const shipTo = {
        addressLine1: shipLine1 || billTo.addressLine1,
        addressLine2: str(row.ship_to_address_line2) || billTo.addressLine2,
        city: str(row.ship_to_city) || billTo.city,
        state: str(row.ship_to_state) || billTo.state,
        pincode: str(row.ship_to_pincode) || billTo.pincode,
        country: 'India'
      }

      const panRaw = str(row.pan_number).toUpperCase()

      const payload: BulkCustomerPayload = {
        companyName,
        customerType,
        parentCompanyName: customerType === 'branch' ? str(row.parent_company_name) || undefined : undefined,
        branchName: customerType === 'branch' ? str(row.branch_name) || undefined : undefined,
        panNumber: panRaw,
        gstNumber: gstNumbers[0]?.number || '',
        gstNumbers,
        contactDetails: {
          primaryContact: str(row.primary_contact),
          email: str(row.email),
          phone: str(row.phone),
          alternatePhone: str(row.alternate_phone)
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
          paymentTerms: str(row.payment_terms) || 'net_30',
          approvalRequired: true
        },
        users
      }

      current = { rowIndex: idx + 2, payload }
      drafts.push(current)
    } else {
      // Continuation row — append extra GST / location / user to current customer
      if (!current) return
      const isHQ = current.payload.customerType !== 'branch'
      if (str(row.gst_number)) current.payload.gstNumbers.push(buildGST(row))
      if (str(row.loc_street)) current.payload.locations.push(buildLocation(row, current.payload.companyName, isHQ))
      if (str(row.user_email)) current.payload.users.push(buildUser(row))
    }
  })

  drafts.forEach(({ rowIndex, payload }) => {
    const errors = validateCustomer(payload)
    if (errors.length > 0) {
      validationErrors.push({ rowIndex, companyName: payload.companyName || 'Unknown', errors })
    } else {
      customers.push(payload)
    }
  })

  return { customers, validationErrors }
}
