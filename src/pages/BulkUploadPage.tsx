import { useState, useRef } from 'react'
import * as XLSX from 'xlsx'
import { bulkCreateCustomers } from '../api/bulkCustomerApi'
import { parseSheetRows } from '../utils/bulkParser'
import { downloadBulkTemplate } from '../utils/templateGenerator'
import { customersApi } from '../services/api'
import type { BulkCustomerPayload, BulkUploadResult } from '../api/bulkCustomerApi'
import type { RowValidationError } from '../utils/bulkParser'

type Stage = 'idle' | 'preview' | 'uploading' | 'done'

export default function BulkUploadPage() {
  const [stage, setStage] = useState<Stage>('idle')
  const [customers, setCustomers] = useState<BulkCustomerPayload[]>([])
  const [validationErrors, setValidationErrors] = useState<RowValidationError[]>([])
  const [uploadResult, setUploadResult] = useState<BulkUploadResult | null>(null)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [fileError, setFileError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [exportLoading, setExportLoading] = useState(false)

  const handleDownloadTemplate = async () => {
    setExportLoading(true)
    try {
      const res = await customersApi.exportAll()
      const customers = res.data?.customers || []
      downloadBulkTemplate(customers.length > 0 ? customers : undefined)
    } catch {
      downloadBulkTemplate()
    } finally {
      setExportLoading(false)
    }
  }

  const resetAll = () => {
    setStage('idle')
    setCustomers([])
    setValidationErrors([])
    setUploadResult(null)
    setUploadError(null)
    setUploadProgress(0)
    setFileError(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setFileError(null)

    const reader = new FileReader()
    reader.onload = (evt) => {
      try {
        const buffer = evt.target?.result as ArrayBuffer
        const wb = XLSX.read(buffer, { type: 'array' })
        const sheetName = wb.SheetNames[0]
        const ws = wb.Sheets[sheetName]
        const rows: Record<string, any>[] = XLSX.utils.sheet_to_json(ws, { defval: '' })

        if (rows.length === 0) {
          setFileError('No data rows found in file.')
          return
        }

        const { customers: parsed, validationErrors: errs } = parseSheetRows(rows)

        if (parsed.length === 0 && errs.length === 0) {
          setFileError('No data rows found in file.')
          return
        }

        setCustomers(parsed)
        setValidationErrors(errs)
        setStage('preview')
      } catch (err: any) {
        setFileError(`Failed to parse file: ${err.message}`)
      }
    }
    reader.readAsArrayBuffer(file)
  }

  const handleUpload = async () => {
    setUploadProgress(0)
    try {
      const result = await bulkCreateCustomers(customers)
      setUploadResult(result)
      setUploadProgress(100)
      setStage('done')
    } catch (err: any) {
      setUploadError(err.message)
      setStage('done')
    }
  }

  const downloadErrorReport = () => {
    const aoa = [
      ['Row Number', 'Company Name', 'Errors'],
      ...validationErrors.map(e => [e.rowIndex, e.companyName, e.errors.join('; ')])
    ]
    const ws = XLSX.utils.aoa_to_sheet(aoa)
    ws['!cols'] = [{ wch: 12 }, { wch: 30 }, { wch: 80 }]
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Errors')
    XLSX.writeFile(wb, 'bulk_upload_errors.xlsx')
  }

  const downloadFullReport = () => {
    if (!uploadResult) return
    const aoa = [
      ['Company Name', 'Status', 'Customer Code', 'Users Created', 'Failure Reason'],
      ...uploadResult.results.map(r => [
        r.companyName,
        r.status,
        r.customerCode || '',
        r.usersCreated ?? '',
        r.reason || ''
      ])
    ]
    const ws = XLSX.utils.aoa_to_sheet(aoa)
    ws['!cols'] = [{ wch: 30 }, { wch: 10 }, { wch: 16 }, { wch: 14 }, { wch: 50 }]
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Report')
    XLSX.writeFile(wb, 'bulk_upload_report.xlsx')
  }

  // ── STAGE: idle ──────────────────────────────────────────────────────────
  if (stage === 'idle') {
    return (
      <div style={{ maxWidth: 720, margin: '0 auto', padding: '32px 16px' }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 24, color: '#111827' }}>
          Bulk Customer Upload
        </h1>

        <button
          onClick={handleDownloadTemplate}
          disabled={exportLoading}
          style={exportLoading ? { ...btnPrimary, opacity: 0.7, cursor: 'not-allowed' } : btnPrimary}
        >
          {exportLoading ? 'Exporting...' : 'Download / Export Customers'}
        </button>

        <div style={{ margin: '24px 0', padding: 16, background: '#f9fafb', borderRadius: 8, border: '1px solid #e5e7eb' }}>
          <p style={{ fontWeight: 600, marginBottom: 8, color: '#374151' }}>Instructions:</p>
          <ul style={{ paddingLeft: 20, color: '#4b5563', lineHeight: 1.8 }}>
            <li>Row 1 is headers. Row 2 is notes/hints. Row 3 onward is data.</li>
            <li>Set <strong>customer_type</strong> to <code>main_admin</code> (headquarters) or <code>branch</code>.</li>
            <li>For branches, fill <strong>parent_company_name</strong> with the exact company name of the parent main client.</li>
            <li>Fill <strong>bill_to_*</strong> address fields. Leave <strong>ship_to_*</strong> blank to copy Bill To automatically.</li>
            <li>Location name is auto-filled as <em>&#123;Company&#125; Headquarters</em> or <em>&#123;Company&#125; Branch</em> if left blank.</li>
            <li>For multiple GST numbers per customer, add extra rows below with <strong>company_name blank</strong> and only fill gst_number/gst_state.</li>
            <li>At least one GST number, one location, and one user are required per customer.</li>
            <li>User role must be <code>central_admin</code> or <code>branch_admin</code>.</li>
            <li>Supported formats: .xlsx, .csv &nbsp;|&nbsp; Maximum 500 customers per file.</li>
          </ul>
        </div>

        <div style={{ marginTop: 16 }}>
          <label style={{ display: 'block', fontWeight: 600, marginBottom: 8, color: '#374151' }}>
            Choose File
          </label>
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.csv"
            onChange={handleFileChange}
            style={{ display: 'block', padding: '8px 0', color: '#374151' }}
          />
          {fileError && (
            <p style={{ marginTop: 8, color: '#dc2626', fontSize: 14 }}>{fileError}</p>
          )}
        </div>
      </div>
    )
  }

  // ── STAGE: preview ───────────────────────────────────────────────────────
  if (stage === 'preview') {
    return (
      <div style={{ maxWidth: 960, margin: '0 auto', padding: '32px 16px' }}>
        <button onClick={resetAll} style={btnSecondary}>← Back</button>

        <div style={{ margin: '20px 0', padding: '12px 16px', background: '#f3f4f6', borderRadius: 8, display: 'flex', gap: 24, alignItems: 'center' }}>
          <span style={{ color: '#16a34a', fontWeight: 600 }}>
            {customers.length} customers ready to upload
          </span>
          <span style={{ color: '#9ca3af' }}>|</span>
          <span style={{ color: validationErrors.length > 0 ? '#dc2626' : '#6b7280', fontWeight: 600 }}>
            {validationErrors.length} customers have errors
          </span>
        </div>

        <div style={{ display: 'flex', gap: 12, marginBottom: 24 }}>
          <button
            onClick={() => { setStage('uploading'); handleUpload() }}
            disabled={customers.length === 0}
            style={customers.length === 0 ? { ...btnPrimary, opacity: 0.5, cursor: 'not-allowed' } : btnPrimary}
          >
            Upload {customers.length} Valid Customers
          </button>
          <button
            onClick={downloadErrorReport}
            disabled={validationErrors.length === 0}
            style={validationErrors.length === 0 ? { ...btnSecondary, opacity: 0.5, cursor: 'not-allowed' } : btnSecondary}
          >
            Download Error Report
          </button>
          <button onClick={resetAll} style={btnSecondary}>Cancel</button>
        </div>

        {validationErrors.length > 0 && (
          <div style={{ marginBottom: 32 }}>
            <h2 style={{ fontSize: 16, fontWeight: 600, color: '#dc2626', marginBottom: 8 }}>
              Validation Errors ({validationErrors.length})
            </h2>
            <div style={{ maxHeight: 300, overflowY: 'auto', border: '1px solid #fecaca', borderRadius: 8 }}>
              <table style={tableStyle}>
                <thead>
                  <tr style={{ background: '#fef2f2' }}>
                    <th style={thStyle}>Row #</th>
                    <th style={thStyle}>Company Name</th>
                    <th style={thStyle}>Errors</th>
                  </tr>
                </thead>
                <tbody>
                  {validationErrors.map((e, i) => (
                    <tr key={i} style={{ borderTop: '1px solid #fee2e2' }}>
                      <td style={tdStyle}>{e.rowIndex}</td>
                      <td style={tdStyle}>{e.companyName}</td>
                      <td style={{ ...tdStyle, color: '#dc2626' }}>{e.errors.join('; ')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {customers.length > 0 && (
          <div>
            <h2 style={{ fontSize: 16, fontWeight: 600, color: '#16a34a', marginBottom: 8 }}>
              Valid Customers ({customers.length})
            </h2>
            <div style={{ maxHeight: 400, overflowY: 'auto', border: '1px solid #d1fae5', borderRadius: 8 }}>
              <table style={tableStyle}>
                <thead>
                  <tr style={{ background: '#f0fdf4' }}>
                    <th style={thStyle}>Company Name</th>
                    <th style={thStyle}>Type</th>
                    <th style={thStyle}>Parent</th>
                    <th style={thStyle}>GST Count</th>
                    <th style={thStyle}>Location</th>
                    <th style={thStyle}>Users</th>
                    <th style={thStyle}>Payment Terms</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.map((c, i) => (
                    <tr key={i} style={{ borderTop: '1px solid #d1fae5' }}>
                      <td style={tdStyle}>{c.companyName}</td>
                      <td style={tdStyle}>{c.customerType === 'branch' ? 'Branch' : 'Main Client'}</td>
                      <td style={tdStyle}>{c.parentCompanyName || '—'}</td>
                      <td style={tdStyle}>{c.gstNumbers.length}</td>
                      <td style={tdStyle}>{c.locations[0]?.name || '—'}</td>
                      <td style={tdStyle}>{c.users.length}</td>
                      <td style={tdStyle}>{c.settings.paymentTerms}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    )
  }

  // ── STAGE: uploading ─────────────────────────────────────────────────────
  if (stage === 'uploading') {
    return (
      <div style={{ maxWidth: 480, margin: '80px auto', padding: '32px', textAlign: 'center' }}>
        <p style={{ fontSize: 18, fontWeight: 600, color: '#374151', marginBottom: 24 }}>
          Uploading customers, please wait...
        </p>
        <div style={{ width: '100%', background: '#e5e7eb', borderRadius: 8, height: 12, overflow: 'hidden' }}>
          <div style={{
            width: `${uploadProgress}%`,
            height: '100%',
            background: '#2563eb',
            borderRadius: 8,
            transition: 'width 0.3s ease'
          }} />
        </div>
        <p style={{ marginTop: 12, color: '#6b7280', fontSize: 14 }}>{uploadProgress}%</p>
      </div>
    )
  }

  // ── STAGE: done ──────────────────────────────────────────────────────────
  return (
    <div style={{ maxWidth: 960, margin: '0 auto', padding: '32px 16px' }}>
      {uploadError ? (
        <>
          <div style={{ padding: 16, background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, marginBottom: 24 }}>
            <p style={{ color: '#dc2626', fontWeight: 600 }}>Upload failed: {uploadError}</p>
          </div>
          <button onClick={resetAll} style={btnPrimary}>Try Again</button>
        </>
      ) : uploadResult ? (
        <>
          <div style={{ padding: 16, background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, marginBottom: 24 }}>
            <p style={{ color: '#15803d', fontWeight: 600, fontSize: 16 }}>
              Upload complete: {uploadResult.created} created, {uploadResult.failed} failed out of {uploadResult.total} total
            </p>
          </div>

          <div style={{ maxHeight: 500, overflowY: 'auto', border: '1px solid #e5e7eb', borderRadius: 8, marginBottom: 24 }}>
            <table style={tableStyle}>
              <thead>
                <tr style={{ background: '#f9fafb' }}>
                  <th style={thStyle}>Company Name</th>
                  <th style={thStyle}>Status</th>
                  <th style={thStyle}>Customer Code</th>
                  <th style={thStyle}>Users Created</th>
                  <th style={thStyle}>Reason</th>
                </tr>
              </thead>
              <tbody>
                {uploadResult.results.map((r, i) => (
                  <tr key={i} style={{ borderTop: '1px solid #f3f4f6' }}>
                    <td style={tdStyle}>{r.companyName}</td>
                    <td style={tdStyle}>
                      {r.status === 'success'
                        ? <span style={{ color: '#16a34a', fontWeight: 600 }}>✓ Success</span>
                        : <span style={{ color: '#dc2626', fontWeight: 600 }}>✗ Failed</span>}
                    </td>
                    <td style={tdStyle}>{r.customerCode || ''}</td>
                    <td style={tdStyle}>{r.status === 'success' ? r.usersCreated : ''}</td>
                    <td style={{ ...tdStyle, color: '#dc2626' }}>{r.reason || ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div style={{ display: 'flex', gap: 12 }}>
            <button onClick={downloadFullReport} style={btnSecondary}>Download Full Report</button>
            <button onClick={resetAll} style={btnPrimary}>Upload Another File</button>
          </div>
        </>
      ) : null}
    </div>
  )
}

// ── Shared styles ────────────────────────────────────────────────────────────
const btnPrimary: React.CSSProperties = {
  padding: '10px 20px', background: '#2563eb', color: '#fff',
  border: 'none', borderRadius: 8, fontWeight: 600, fontSize: 14,
  cursor: 'pointer'
}

const btnSecondary: React.CSSProperties = {
  padding: '10px 20px', background: '#fff', color: '#374151',
  border: '1px solid #d1d5db', borderRadius: 8, fontWeight: 600, fontSize: 14,
  cursor: 'pointer'
}

const tableStyle: React.CSSProperties = {
  width: '100%', borderCollapse: 'collapse', fontSize: 13
}

const thStyle: React.CSSProperties = {
  padding: '10px 12px', textAlign: 'left', fontWeight: 600,
  color: '#374151', whiteSpace: 'nowrap'
}

const tdStyle: React.CSSProperties = {
  padding: '9px 12px', color: '#4b5563', verticalAlign: 'top'
}
