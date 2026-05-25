import * as XLSX from 'xlsx'

const HEADERS = [
  'company_name', 'primary_contact', 'email', 'phone', 'alternate_phone', 'pan_number',
  'gst_number', 'gst_state',
  'billing_street', 'billing_city', 'billing_state', 'billing_pincode',
  'location_name', 'location_type', 'loc_street', 'loc_city', 'loc_state',
  'loc_pincode', 'budget_amount', 'budget_period',
  'user_first_name', 'user_last_name', 'user_email', 'user_password', 'user_role',
  'location_access',
  'payment_terms', 'access_modes', 'require_approval', 'max_order_value',
  'auto_approval_limit', 'aadhaar_number', 'gst_certificate_no'
]

const EXAMPLE_ROW = [
  'Tata Steel Ltd', 'Rajan S', 'rajan@tata.com', '9800000001', '',
  'AAACT1234C', '27AAACT1234C1Z5', 'MH',
  'MG Road', 'Mumbai', 'Maharashtra', '400001',
  'Mumbai HQ', 'plant', 'MG Road', 'Mumbai', 'Maharashtra', '400001',
  500000, 'monthly',
  'Rajan', 'S', 'rajan@tata.com', 'SecurePass@1', 'central_admin', '',
  'net_30', 'web', 'true', 1000000, 50000, '', ''
]

const EXTRA_ROW = [
  '', '', '', '', '',
  '', '29AAACT1234C1Z3', 'KA',
  '', '', '', '',
  'Bangalore Warehouse', 'warehouse', 'Ring Rd', 'Bangalore', 'Karnataka', '560001',
  200000, 'monthly',
  'Priya', 'Sharma', 'priya@tata.com', 'SecurePass@2', 'branch_admin', 'Bangalore Warehouse',
  '', '', '', '', '', '', ''
]

const EMPTY_ROW = new Array(HEADERS.length).fill('')

export function downloadBulkTemplate(): void {
  const aoa = [HEADERS, EXAMPLE_ROW, EXTRA_ROW, EMPTY_ROW]
  const ws = XLSX.utils.aoa_to_sheet(aoa)

  // Column width for readability
  ws['!cols'] = HEADERS.map(() => ({ wch: 20 }))

  // Apply cell colors if the 's' property is supported (xlsx-style / sheetjs-style)
  // Color bands: A-F green, G-H purple, I-L coral, M-T amber, U-Z blue, AA-AE gray, AF-AG gray
  const colorMap: Record<number, string> = {
    0: 'E1F5EE', 1: 'E1F5EE', 2: 'E1F5EE', 3: 'E1F5EE', 4: 'E1F5EE', 5: 'E1F5EE', // A-F
    6: 'EEEDFE', 7: 'EEEDFE',                                                          // G-H
    8: 'FAECE7', 9: 'FAECE7', 10: 'FAECE7', 11: 'FAECE7',                             // I-L
    12: 'FAEEDA', 13: 'FAEEDA', 14: 'FAEEDA', 15: 'FAEEDA',
    16: 'FAEEDA', 17: 'FAEEDA', 18: 'FAEEDA', 19: 'FAEEDA',                           // M-T
    20: 'E6F1FB', 21: 'E6F1FB', 22: 'E6F1FB', 23: 'E6F1FB', 24: 'E6F1FB', 25: 'E6F1FB', // U-Z
    26: 'F1EFE8', 27: 'F1EFE8', 28: 'F1EFE8', 29: 'F1EFE8', 30: 'F1EFE8',            // AA-AE
    31: 'F1EFE8', 32: 'F1EFE8'                                                          // AF-AG
  }

  try {
    // Only attempt styling on row 1 (header) — silently skip if not supported
    HEADERS.forEach((_, colIdx) => {
      const cellAddr = XLSX.utils.encode_cell({ r: 0, c: colIdx })
      if (ws[cellAddr] && colorMap[colIdx]) {
        ws[cellAddr].s = {
          fill: { fgColor: { rgb: colorMap[colIdx] } },
          font: { bold: true }
        }
      }
    })
  } catch {
    // xlsx-style not available — skip colors, do not crash
  }

  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Customers')
  XLSX.writeFile(wb, 'tradenxt_bulk_customer_template.xlsx')
}
