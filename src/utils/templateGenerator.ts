import * as XLSX from 'xlsx'

export type ExportCustomer = {
  companyName: string
  customerType: 'main_admin' | 'branch'
  parentCustomerId?: { companyName: string } | string | null
  branchName?: string
  panNumber?: string
  gstin?: string
  gstNumbers?: { number: string; state: string }[]
  gstNumber?: string
  contactDetails?: { primaryContact?: string; email?: string; phone?: string; alternatePhone?: string }
  billToAddress?: { addressLine1?: string; addressLine2?: string; city?: string; state?: string; pincode?: string }
  shipToAddress?: { addressLine1?: string; addressLine2?: string; city?: string; state?: string; pincode?: string }
  locations?: { name?: string; type?: string; address?: { street?: string; city?: string; state?: string; pincode?: string }; monthlyBudget?: number; budgetPeriod?: string }[]
  users?: { firstName?: string; lastName?: string; email?: string; phone?: string; role?: string }[]
  settings?: { paymentTerms?: string; accessModes?: string[] }
}

// ── Column definitions ────────────────────────────────────────────────────────

const HEADERS = [
  // Company
  'company_name', 'pan_number',
  // Type
  'customer_type', 'parent_company_name', 'branch_name',
  // Contact
  'primary_contact', 'email', 'phone', 'alternate_phone',
  // GST
  'gst_number', 'gst_state',
  // Bill To
  'bill_to_address_line1', 'bill_to_address_line2', 'bill_to_city', 'bill_to_state', 'bill_to_pincode',
  // Ship To (leave blank = same as Bill To)
  'ship_to_address_line1', 'ship_to_address_line2', 'ship_to_city', 'ship_to_state', 'ship_to_pincode',
  // Location
  'location_name', 'location_type', 'loc_street', 'loc_city', 'loc_state', 'loc_pincode', 'loc_monthly_budget', 'loc_budget_period',
  // User
  'user_first_name', 'user_last_name', 'user_email', 'user_phone', 'user_password', 'user_role',
  // Settings
  'payment_terms', 'access_modes',
]

// col index map (auto-derived so adding columns above doesn't break it)
const H = Object.fromEntries(HEADERS.map((h, i) => [h, i]))

// Color bands per column index
const COLOR_MAP: Record<number, string> = {
  [H.company_name]: 'D6F5E3', [H.pan_number]: 'D6F5E3',
  [H.customer_type]: 'EDE9FE', [H.parent_company_name]: 'EDE9FE', [H.branch_name]: 'EDE9FE',
  [H.primary_contact]: 'FDECEA', [H.email]: 'FDECEA', [H.phone]: 'FDECEA', [H.alternate_phone]: 'FDECEA',
  [H.gst_number]: 'FEF3C7', [H.gst_state]: 'FEF3C7',
  [H.bill_to_address_line1]: 'DBEAFE', [H.bill_to_address_line2]: 'DBEAFE',
  [H.bill_to_city]: 'DBEAFE', [H.bill_to_state]: 'DBEAFE', [H.bill_to_pincode]: 'DBEAFE',
  [H.ship_to_address_line1]: 'CCFBF1', [H.ship_to_address_line2]: 'CCFBF1',
  [H.ship_to_city]: 'CCFBF1', [H.ship_to_state]: 'CCFBF1', [H.ship_to_pincode]: 'CCFBF1',
  [H.location_name]: 'FFEDD5', [H.location_type]: 'FFEDD5', [H.loc_street]: 'FFEDD5',
  [H.loc_city]: 'FFEDD5', [H.loc_state]: 'FFEDD5', [H.loc_pincode]: 'FFEDD5',
  [H.loc_monthly_budget]: 'FFEDD5', [H.loc_budget_period]: 'FFEDD5',
  [H.user_first_name]: 'E0E7FF', [H.user_last_name]: 'E0E7FF', [H.user_email]: 'E0E7FF',
  [H.user_phone]: 'E0E7FF', [H.user_password]: 'E0E7FF', [H.user_role]: 'E0E7FF',
  [H.payment_terms]: 'F3F4F6', [H.access_modes]: 'F3F4F6',
}

const NOTES_ROW: string[] = Array(HEADERS.length).fill('')
NOTES_ROW[H.company_name]             = 'Required'
NOTES_ROW[H.pan_number]               = 'Required — 10-char PAN e.g. AAAAA0000A'
NOTES_ROW[H.customer_type]            = 'Required — main_admin or branch'
NOTES_ROW[H.parent_company_name]      = 'Required if branch — exact company_name of parent'
NOTES_ROW[H.branch_name]              = 'Optional — display name for branch'
NOTES_ROW[H.primary_contact]          = 'Required — contact person name'
NOTES_ROW[H.email]                    = 'Required — unique company email'
NOTES_ROW[H.phone]                    = 'Required — 10 digits'
NOTES_ROW[H.alternate_phone]          = 'Optional — 10 digits'
NOTES_ROW[H.gst_number]               = 'Required — 15-char GSTIN e.g. 22AAAAA0000A1Z5'
NOTES_ROW[H.gst_state]                = 'Full state name e.g. Maharashtra (for multiple GSTs add extra rows below with company_name blank)'
NOTES_ROW[H.bill_to_address_line1]    = 'Required — Building / Street'
NOTES_ROW[H.bill_to_address_line2]    = 'Optional — Area / Landmark'
NOTES_ROW[H.bill_to_city]             = 'Required'
NOTES_ROW[H.bill_to_state]            = 'Required — full state name e.g. Maharashtra'
NOTES_ROW[H.bill_to_pincode]          = 'Required — 6 digits'
NOTES_ROW[H.ship_to_address_line1]    = 'Leave blank to copy Bill To automatically'
NOTES_ROW[H.ship_to_address_line2]    = 'Optional'
NOTES_ROW[H.ship_to_city]             = 'Leave blank to copy Bill To'
NOTES_ROW[H.ship_to_state]            = 'Leave blank to copy Bill To'
NOTES_ROW[H.ship_to_pincode]          = 'Leave blank to copy Bill To'
NOTES_ROW[H.location_name]            = 'Auto-filled if blank: {Company} Headquarters or {Company} Branch'
NOTES_ROW[H.location_type]            = 'Required — plant / warehouse / office'
NOTES_ROW[H.loc_street]               = 'Required — location street address'
NOTES_ROW[H.loc_city]                 = 'Required'
NOTES_ROW[H.loc_state]                = 'Required — full state name'
NOTES_ROW[H.loc_pincode]              = 'Required — 6 digits'
NOTES_ROW[H.loc_monthly_budget]       = 'Optional — monthly budget in INR (numbers only)'
NOTES_ROW[H.loc_budget_period]        = 'Optional — monthly or quarterly (default: monthly)'
NOTES_ROW[H.user_first_name]          = 'Required'
NOTES_ROW[H.user_last_name]           = 'Required'
NOTES_ROW[H.user_email]               = 'Required — unique user email'
NOTES_ROW[H.user_phone]               = 'Optional — 10 digits'
NOTES_ROW[H.user_password]            = 'Optional — min 8 chars (auto-generated if blank)'
NOTES_ROW[H.user_role]                = 'Required — central_admin or branch_admin'
NOTES_ROW[H.payment_terms]            = 'net_15 / net_30 / net_45 / net_60 / advance (default: net_30)'
NOTES_ROW[H.access_modes]             = 'web or mobile or web,mobile (default: web)'

function customerToRows(c: ExportCustomer): (string | number)[][] {
  const parentName = typeof c.parentCustomerId === 'object' && c.parentCustomerId
    ? (c.parentCustomerId as any).companyName
    : ''
  const gsts = c.gstNumbers?.length
    ? c.gstNumbers
    : (c.gstin || c.gstNumber) ? [{ number: c.gstin || c.gstNumber || '', state: '' }] : []
  const bill = c.billToAddress || {}
  const ship = c.shipToAddress || {}
  const loc = c.locations?.[0]
  const user = c.users?.[0]
  const accessModes = c.settings?.accessModes?.join(',') || 'web'

  const mainRow: (string | number)[] = Array(HEADERS.length).fill('')
  mainRow[H.company_name]          = c.companyName
  mainRow[H.pan_number]            = c.panNumber || ''
  mainRow[H.customer_type]         = c.customerType
  mainRow[H.parent_company_name]   = parentName
  mainRow[H.branch_name]           = c.branchName || ''
  mainRow[H.primary_contact]       = c.contactDetails?.primaryContact || ''
  mainRow[H.email]                 = c.contactDetails?.email || ''
  mainRow[H.phone]                 = c.contactDetails?.phone || ''
  mainRow[H.alternate_phone]       = c.contactDetails?.alternatePhone || ''
  mainRow[H.gst_number]            = gsts[0]?.number || ''
  mainRow[H.gst_state]             = gsts[0]?.state || ''
  mainRow[H.bill_to_address_line1] = bill.addressLine1 || ''
  mainRow[H.bill_to_address_line2] = bill.addressLine2 || ''
  mainRow[H.bill_to_city]          = bill.city || ''
  mainRow[H.bill_to_state]         = bill.state || ''
  mainRow[H.bill_to_pincode]       = bill.pincode || ''
  mainRow[H.ship_to_address_line1] = ship.addressLine1 || ''
  mainRow[H.ship_to_address_line2] = ship.addressLine2 || ''
  mainRow[H.ship_to_city]          = ship.city || ''
  mainRow[H.ship_to_state]         = ship.state || ''
  mainRow[H.ship_to_pincode]       = ship.pincode || ''
  mainRow[H.location_name]         = loc?.name || ''
  mainRow[H.location_type]         = loc?.type || 'office'
  mainRow[H.loc_street]            = loc?.address?.street || ''
  mainRow[H.loc_city]              = loc?.address?.city || ''
  mainRow[H.loc_state]             = loc?.address?.state || ''
  mainRow[H.loc_pincode]           = loc?.address?.pincode || ''
  mainRow[H.loc_monthly_budget]    = loc?.monthlyBudget || ''
  mainRow[H.loc_budget_period]     = loc?.budgetPeriod || 'monthly'
  mainRow[H.user_first_name]       = user?.firstName || ''
  mainRow[H.user_last_name]        = user?.lastName || ''
  mainRow[H.user_email]            = user?.email || ''
  mainRow[H.user_phone]            = user?.phone || ''
  mainRow[H.user_password]         = ''
  mainRow[H.user_role]             = user?.role || ''
  mainRow[H.payment_terms]         = c.settings?.paymentTerms || 'net_30'
  mainRow[H.access_modes]          = accessModes

  const rows: (string | number)[][] = [mainRow]

  // Extra GST rows (blank company_name, only gst_number + gst_state filled)
  for (let i = 1; i < gsts.length; i++) {
    const extraGst: (string | number)[] = Array(HEADERS.length).fill('')
    extraGst[H.gst_number] = gsts[i].number
    extraGst[H.gst_state]  = gsts[i].state
    rows.push(extraGst)
  }

  // Extra location rows
  for (let i = 1; i < (c.locations?.length || 0); i++) {
    const l = c.locations![i]
    const extraLoc: (string | number)[] = Array(HEADERS.length).fill('')
    extraLoc[H.location_name]      = l.name || ''
    extraLoc[H.location_type]      = l.type || 'office'
    extraLoc[H.loc_street]         = l.address?.street || ''
    extraLoc[H.loc_city]           = l.address?.city || ''
    extraLoc[H.loc_state]          = l.address?.state || ''
    extraLoc[H.loc_pincode]        = l.address?.pincode || ''
    extraLoc[H.loc_monthly_budget] = l.monthlyBudget || ''
    extraLoc[H.loc_budget_period]  = l.budgetPeriod || 'monthly'
    rows.push(extraLoc)
  }

  // Extra user rows
  for (let i = 1; i < (c.users?.length || 0); i++) {
    const u = c.users![i]
    const extraUser: (string | number)[] = Array(HEADERS.length).fill('')
    extraUser[H.user_first_name] = u.firstName || ''
    extraUser[H.user_last_name]  = u.lastName || ''
    extraUser[H.user_email]      = u.email || ''
    extraUser[H.user_phone]      = u.phone || ''
    extraUser[H.user_role]       = u.role || ''
    rows.push(extraUser)
  }

  return rows
}

export function downloadBulkTemplate(existingCustomers?: ExportCustomer[]): void {
  const dataRows: (string | number)[][] = existingCustomers?.length
    ? existingCustomers.flatMap(customerToRows)
    : []

  const aoa = [HEADERS, NOTES_ROW, ...dataRows]
  const ws = XLSX.utils.aoa_to_sheet(aoa)

  ws['!cols'] = HEADERS.map((h) => ({
    wch: h.startsWith('bill_to') || h.startsWith('ship_to') || h === 'location_name' || h === 'gst_state' ? 32 : 22
  }))

  // Freeze header + notes rows
  ws['!freeze'] = { xSplit: 0, ySplit: 2 }

  try {
    HEADERS.forEach((_, colIdx) => {
      const cellAddr = XLSX.utils.encode_cell({ r: 0, c: colIdx })
      if (ws[cellAddr] && COLOR_MAP[colIdx]) {
        ws[cellAddr].s = {
          fill: { fgColor: { rgb: COLOR_MAP[colIdx] } },
          font: { bold: true },
          alignment: { wrapText: true }
        }
      }
    })
    HEADERS.forEach((_, colIdx) => {
      const cellAddr = XLSX.utils.encode_cell({ r: 1, c: colIdx })
      if (ws[cellAddr]) {
        ws[cellAddr].s = {
          font: { italic: true, color: { rgb: '6B7280' }, sz: 9 },
          alignment: { wrapText: true }
        }
      }
    })
  } catch {
    // xlsx-style not available — skip colors
  }

  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Customers')
  XLSX.writeFile(wb, 'tradenxt_bulk_customer_template.xlsx')
}
