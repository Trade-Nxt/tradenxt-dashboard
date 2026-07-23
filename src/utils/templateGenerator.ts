import * as XLSX from 'xlsx'

export type ExportCustomer = {
  companyName: string
  customerType: 'main_admin' | 'branch'
  parentCustomerId?: { companyName: string } | string | null
  branchName?: string
  panNumber?: string
  gstNumbers?: { number: string; state: string }[]
  gstNumber?: string
  contactDetails?: { primaryContact?: string; email?: string; phone?: string; alternatePhone?: string }
  billToAddress?: { addressLine1?: string; addressLine2?: string; city?: string; state?: string; pincode?: string }
  shipToAddress?: { addressLine1?: string; addressLine2?: string; city?: string; state?: string; pincode?: string }
  locations?: { name?: string; type?: string; address?: { street?: string; city?: string; state?: string; pincode?: string }; monthlyBudget?: number }[]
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
  'location_name', 'location_type', 'loc_street', 'loc_city', 'loc_state', 'loc_pincode', 'loc_monthly_budget',
  // User
  'user_first_name', 'user_last_name', 'user_email', 'user_phone', 'user_password', 'user_role',
  // Settings
  'payment_terms', 'access_modes',
]

// Color bands per column index
const COLOR_MAP: Record<number, string> = {
  0: 'D6F5E3', 1: 'D6F5E3',                                                       // company — green
  2: 'EDE9FE', 3: 'EDE9FE', 4: 'EDE9FE',                                         // type — purple
  5: 'FDECEA', 6: 'FDECEA', 7: 'FDECEA', 8: 'FDECEA',                           // contact — coral
  9: 'FEF3C7', 10: 'FEF3C7',                                                      // GST — amber
  11: 'DBEAFE', 12: 'DBEAFE', 13: 'DBEAFE', 14: 'DBEAFE', 15: 'DBEAFE',         // bill to — blue
  16: 'CCFBF1', 17: 'CCFBF1', 18: 'CCFBF1', 19: 'CCFBF1', 20: 'CCFBF1',        // ship to — teal
  21: 'FFEDD5', 22: 'FFEDD5', 23: 'FFEDD5', 24: 'FFEDD5', 25: 'FFEDD5', 26: 'FFEDD5', 27: 'FFEDD5', // location — orange
  28: 'E0E7FF', 29: 'E0E7FF', 30: 'E0E7FF', 31: 'E0E7FF', 32: 'E0E7FF', 33: 'E0E7FF', // user — indigo
  34: 'F3F4F6', 35: 'F3F4F6',                                                     // settings — gray
}

const NOTES_ROW: string[] = [
  // company
  'Required', 'Optional',
  // type
  'main_admin or branch', 'Required if branch — exact company_name of parent', 'Optional — display name for branch',
  // contact
  'Required', 'Required', '10 digits', 'Optional',
  // gst
  'Required — 15-char GSTIN', '2-letter state code e.g. MH',
  // bill to
  'Required', 'Optional (Area/Landmark)', 'Required', 'Required — full state name', 'Required — 6 digits',
  // ship to
  'Leave blank to copy Bill To', 'Optional', 'Leave blank to copy', 'Leave blank to copy', 'Leave blank to copy',
  // location
  'Auto-filled if blank: {company} Headquarters/Branch', 'plant / warehouse / office', 'Required', 'Required', 'Required — full state name', 'Required — 6 digits', 'Optional — monthly budget in INR',
  // user
  'Required', 'Required', 'Required', '10 digits (Optional)', 'Min 8 chars', 'central_admin or branch_admin',
  // settings
  'net_15 / net_30 / net_45 / advance', 'web or mobile or web,mobile',
]

function customerToRows(c: ExportCustomer): (string | number)[][] {
  const parentName = typeof c.parentCustomerId === 'object' && c.parentCustomerId
    ? c.parentCustomerId.companyName
    : ''
  const gsts = c.gstNumbers?.length ? c.gstNumbers : (c.gstNumber ? [{ number: c.gstNumber, state: '' }] : [])
  const bill = c.billToAddress || {}
  const ship = c.shipToAddress || {}
  const loc = c.locations?.[0]
  const user = c.users?.[0]
  const accessModes = c.settings?.accessModes?.join(',') || 'web'

  const mainRow: (string | number)[] = [
    c.companyName, c.panNumber || '',
    c.customerType, parentName, c.branchName || '',
    c.contactDetails?.primaryContact || '', c.contactDetails?.email || '',
    c.contactDetails?.phone || '', c.contactDetails?.alternatePhone || '',
    gsts[0]?.number || '', gsts[0]?.state || '',
    bill.addressLine1 || '', bill.addressLine2 || '', bill.city || '', bill.state || '', bill.pincode || '',
    ship.addressLine1 || '', ship.addressLine2 || '', ship.city || '', ship.state || '', ship.pincode || '',
    loc?.name || '', loc?.type || 'office', loc?.address?.street || '', loc?.address?.city || '', loc?.address?.state || '', loc?.address?.pincode || '', loc?.monthlyBudget || '',
    user?.firstName || '', user?.lastName || '', user?.email || '', user?.phone || '', '', user?.role || '',
    c.settings?.paymentTerms || 'net_30', accessModes,
  ]

  const rows: (string | number)[][] = [mainRow]

  // Extra GST rows
  for (let i = 1; i < gsts.length; i++) {
    const extraGst: (string | number)[] = Array(HEADERS.length).fill('')
    extraGst[8] = gsts[i].number
    extraGst[9] = gsts[i].state
    rows.push(extraGst)
  }

  // Extra location rows
  for (let i = 1; i < (c.locations?.length || 0); i++) {
    const l = c.locations![i]
    const extraLoc: (string | number)[] = Array(HEADERS.length).fill('')
    extraLoc[21] = l.name || ''
    extraLoc[22] = l.type || 'office'
    extraLoc[23] = l.address?.street || ''
    extraLoc[24] = l.address?.city || ''
    extraLoc[25] = l.address?.state || ''
    extraLoc[26] = l.address?.pincode || ''
    extraLoc[27] = l.monthlyBudget || ''
    rows.push(extraLoc)
  }

  // Extra user rows
  for (let i = 1; i < (c.users?.length || 0); i++) {
    const u = c.users![i]
    const extraUser: (string | number)[] = Array(HEADERS.length).fill('')
    extraUser[28] = u.firstName || ''
    extraUser[29] = u.lastName || ''
    extraUser[30] = u.email || ''
    extraUser[31] = u.phone || ''
    extraUser[33] = u.role || ''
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
    wch: h.startsWith('bill_to') || h.startsWith('ship_to') || h === 'location_name' ? 30 : 22
  }))

  // Freeze header row
  ws['!freeze'] = { xSplit: 0, ySplit: 1 }

  try {
    // Style header row (row 0) with color bands + bold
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
    // Style notes row (row 1) — italic gray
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
