import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import * as XLSX from 'xlsx'
import { ArrowLeft, Download, Upload, CheckCircle, XCircle, AlertTriangle } from 'lucide-react'
import { toast } from 'sonner'
import { bulkVendorsApi } from '@/services/api'

type Phase = 'idle' | 'validated' | 'importing' | 'done'

interface RowResult {
  row: number
  companyName: string
  status: 'valid' | 'invalid' | 'success' | 'failed'
  errors?: string[]
  vendorCode?: string
  username?: string
}

interface Summary {
  total: number
  valid?: number
  invalid?: number
  created?: number
  failed?: number
}

export default function VendorBulkUploadPage() {
  const navigate = useNavigate()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [phase, setPhase] = useState<Phase>('idle')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [summary, setSummary] = useState<Summary | null>(null)
  const [results, setResults] = useState<RowResult[]>([])

  const reset = () => {
    setPhase('idle')
    setSelectedFile(null)
    setFileError(null)
    setSummary(null)
    setResults([])
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setFileError(null)
    if (!/\.(xlsx|csv)$/i.test(file.name)) {
      setFileError('Only .xlsx and .csv files are allowed')
      return
    }
    setSelectedFile(file)
    setPhase('idle')
    setSummary(null)
    setResults([])
  }

  const handleDownloadTemplate = async () => {
    try {
      const res = await bulkVendorsApi.downloadTemplate()
      const url = URL.createObjectURL(new Blob([res.data]))
      const a = document.createElement('a')
      a.href = url
      a.download = 'vendor_bulk_template.xlsx'
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      toast.error('Failed to download template')
    }
  }

  const handleValidate = async () => {
    if (!selectedFile) return
    setLoading(true)
    setFileError(null)
    try {
      const res = await bulkVendorsApi.validate(selectedFile)
      const d = res.data.data
      setSummary({ total: d.total, valid: d.valid, invalid: d.invalid })
      setResults(d.results.map((r: any) => ({ ...r, status: r.valid ? 'valid' : 'invalid' })))
      setPhase('validated')
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Validation failed')
    } finally {
      setLoading(false)
    }
  }

  const handleImport = async () => {
    if (!selectedFile) return
    setLoading(true)
    setPhase('importing')
    try {
      const res = await bulkVendorsApi.import(selectedFile)
      const d = res.data.data
      setSummary({ total: d.total, created: d.created, failed: d.failed })
      setResults(d.results.map((r: any) => ({ ...r, status: r.status === 'success' ? 'success' : 'failed', errors: r.errors || (r.error ? [r.error] : []) })))
      setPhase('done')
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Import failed')
      setPhase('validated')
    } finally {
      setLoading(false)
    }
  }

  const downloadErrorReport = () => {
    const errorRows = results.filter(r => r.status === 'invalid' || r.status === 'failed')
    if (errorRows.length === 0) return
    const aoa = [
      ['Row #', 'Company Name', 'Errors'],
      ...errorRows.map(r => [r.row, r.companyName, (r.errors || []).join('; ')]),
    ]
    const ws = XLSX.utils.aoa_to_sheet(aoa)
    ws['!cols'] = [{ wch: 8 }, { wch: 32 }, { wch: 90 }]
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Errors')
    XLSX.writeFile(wb, 'vendor_bulk_errors.xlsx')
  }

  const downloadImportReport = () => {
    const aoa = [
      ['Row #', 'Company Name', 'Status', 'Vendor Code', 'Username', 'Failure Reason'],
      ...results.map(r => [
        r.row, r.companyName,
        r.status === 'success' ? 'Success' : 'Failed',
        r.vendorCode || '',
        r.username || '',
        (r.errors || []).join('; '),
      ]),
    ]
    const ws = XLSX.utils.aoa_to_sheet(aoa)
    ws['!cols'] = [{ wch: 8 }, { wch: 32 }, { wch: 10 }, { wch: 14 }, { wch: 28 }, { wch: 60 }]
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Import Report')
    XLSX.writeFile(wb, 'vendor_bulk_import_report.xlsx')
  }

  const validCount = results.filter(r => r.status === 'valid').length
  const invalidCount = results.filter(r => r.status === 'invalid').length

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <button
          onClick={() => navigate('/vendors')}
          className="flex items-center text-sm text-gray-500 hover:text-gray-800 mb-3 transition-colors"
        >
          <ArrowLeft className="h-4 w-4 mr-1.5" />
          Back to Vendors
        </button>
        <h1 className="text-2xl font-bold text-gray-900">Bulk Vendor Upload</h1>
        <p className="text-gray-600">Upload multiple vendors at once using a spreadsheet</p>
      </div>

      {/* Step 1 — Download template + upload file */}
      <div className="card p-6 space-y-5">
        <h2 className="text-base font-semibold text-gray-900">Step 1 — Prepare your file</h2>

        <div className="flex items-center gap-3">
          <button
            onClick={handleDownloadTemplate}
            className="btn-secondary flex items-center gap-2 text-sm"
          >
            <Download className="h-4 w-4" />
            Download Sample Template
          </button>
          <span className="text-sm text-gray-500">Fill in the template, then upload it below</span>
        </div>

        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 text-sm text-gray-600 space-y-1">
          <p className="font-medium text-gray-700">Instructions:</p>
          <ul className="list-disc list-inside space-y-1">
            <li>Row 1 is headers — do not modify them</li>
            <li>Leave <strong>whStreet/whCity/whState/whPincode</strong> all blank to auto-copy registered address</li>
            <li>Fill all 4 warehouse fields or leave all 4 blank — partial fill will fail the row</li>
            <li><strong>confirmAccountNumber</strong> must match accountNumber — it is not stored</li>
            <li><strong>portalAccess</strong> and <strong>isActive</strong>: use TRUE or FALSE (default FALSE and TRUE respectively)</li>
            <li><strong>preferredDeliveryDays</strong>: comma-separated from Mon,Tue,Wed,Thu,Fri,Sat</li>
            <li>Supported formats: .xlsx, .csv — maximum 500 rows per file</li>
          </ul>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Choose File</label>
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.csv"
            onChange={handleFileChange}
            className="block text-sm text-gray-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100"
          />
          {fileError && <p className="mt-2 text-sm text-red-600">{fileError}</p>}
          {selectedFile && !fileError && (
            <p className="mt-2 text-sm text-gray-500">Selected: <span className="font-medium">{selectedFile.name}</span></p>
          )}
        </div>
      </div>

      {/* Step 2 — Validate */}
      <div className="card p-6 space-y-4">
        <h2 className="text-base font-semibold text-gray-900">Step 2 — Validate</h2>
        <p className="text-sm text-gray-600">Check all rows for errors before importing. No data will be written.</p>
        <button
          onClick={handleValidate}
          disabled={!selectedFile || loading || phase === 'importing'}
          className="btn-primary flex items-center gap-2 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading && phase === 'idle' ? (
            <><div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" /> Validating...</>
          ) : (
            <><Upload className="h-4 w-4" /> Validate File</>
          )}
        </button>
      </div>

      {/* Validation results */}
      {(phase === 'validated' || phase === 'done') && summary && (
        <div className="card p-6 space-y-4">
          {/* Summary bar */}
          <div className="flex flex-wrap gap-4 items-center">
            <span className="text-sm font-medium text-gray-700">Total rows: <strong>{summary.total}</strong></span>
            {summary.valid !== undefined && (
              <span className="inline-flex items-center gap-1 text-sm font-medium text-green-700">
                <CheckCircle className="h-4 w-4" /> {summary.valid} valid
              </span>
            )}
            {summary.invalid !== undefined && summary.invalid > 0 && (
              <span className="inline-flex items-center gap-1 text-sm font-medium text-red-700">
                <XCircle className="h-4 w-4" /> {summary.invalid} invalid
              </span>
            )}
            {summary.created !== undefined && (
              <span className="inline-flex items-center gap-1 text-sm font-medium text-green-700">
                <CheckCircle className="h-4 w-4" /> {summary.created} created
              </span>
            )}
            {summary.failed !== undefined && summary.failed > 0 && (
              <span className="inline-flex items-center gap-1 text-sm font-medium text-red-700">
                <XCircle className="h-4 w-4" /> {summary.failed} failed
              </span>
            )}
          </div>

          {/* Invalid rows */}
          {results.some(r => r.status === 'invalid' || r.status === 'failed') && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-semibold text-red-700 flex items-center gap-1">
                  <AlertTriangle className="h-4 w-4" />
                  Rows with errors
                </h3>
                <button onClick={downloadErrorReport} className="text-xs text-primary-600 hover:underline">
                  Download error report
                </button>
              </div>
              <div className="max-h-64 overflow-y-auto border border-red-200 rounded-lg">
                <table className="min-w-full text-xs">
                  <thead className="bg-red-50 sticky top-0">
                    <tr>
                      <th className="px-3 py-2 text-left font-semibold text-gray-600 w-16">Row</th>
                      <th className="px-3 py-2 text-left font-semibold text-gray-600 w-48">Company Name</th>
                      <th className="px-3 py-2 text-left font-semibold text-gray-600">Errors</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-red-100">
                    {results.filter(r => r.status === 'invalid' || r.status === 'failed').map((r, i) => (
                      <tr key={i} className="bg-white">
                        <td className="px-3 py-2 text-gray-500">{r.row}</td>
                        <td className="px-3 py-2 font-medium text-gray-800">{r.companyName}</td>
                        <td className="px-3 py-2 text-red-600">{(r.errors || []).join(' • ')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Valid rows preview */}
          {results.some(r => r.status === 'valid' || r.status === 'success') && (
            <div>
              <h3 className="text-sm font-semibold text-green-700 flex items-center gap-1 mb-2">
                <CheckCircle className="h-4 w-4" />
                {phase === 'done' ? 'Successfully imported' : 'Valid rows ready to import'}
              </h3>
              <div className="max-h-64 overflow-y-auto border border-green-200 rounded-lg">
                <table className="min-w-full text-xs">
                  <thead className="bg-green-50 sticky top-0">
                    <tr>
                      <th className="px-3 py-2 text-left font-semibold text-gray-600 w-16">Row</th>
                      <th className="px-3 py-2 text-left font-semibold text-gray-600">Company Name</th>
                      {phase === 'done' && <th className="px-3 py-2 text-left font-semibold text-gray-600">Vendor Code</th>}
                      {phase === 'done' && <th className="px-3 py-2 text-left font-semibold text-gray-600">Username</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-green-100">
                    {results.filter(r => r.status === 'valid' || r.status === 'success').map((r, i) => (
                      <tr key={i} className="bg-white">
                        <td className="px-3 py-2 text-gray-500">{r.row}</td>
                        <td className="px-3 py-2 font-medium text-gray-800">{r.companyName}</td>
                        {phase === 'done' && <td className="px-3 py-2 text-gray-600">{r.vendorCode || ''}</td>}
                        {phase === 'done' && <td className="px-3 py-2 text-gray-600">{r.username || ''}</td>}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Step 3 — Import */}
      {phase === 'validated' && (
        <div className="card p-6 space-y-4">
          <h2 className="text-base font-semibold text-gray-900">Step 3 — Import Valid Rows</h2>
          {validCount === 0 ? (
            <p className="text-sm text-gray-500">No valid rows to import. Fix the errors above and re-validate.</p>
          ) : (
            <>
              <p className="text-sm text-gray-600">
                <strong>{validCount}</strong> vendor{validCount !== 1 ? 's' : ''} will be created.
                {invalidCount > 0 && <span className="text-amber-600"> {invalidCount} invalid row{invalidCount !== 1 ? 's' : ''} will be skipped.</span>}
              </p>
              <button
                onClick={handleImport}
                disabled={loading}
                className="btn-primary flex items-center gap-2 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <><div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" /> Importing...</>
                ) : (
                  <><CheckCircle className="h-4 w-4" /> Import {validCount} Valid Vendor{validCount !== 1 ? 's' : ''}</>
                )}
              </button>
            </>
          )}
        </div>
      )}

      {/* Done actions */}
      {phase === 'done' && (
        <div className="card p-6">
          <div className="flex flex-wrap gap-3">
            <button onClick={downloadImportReport} className="btn-secondary flex items-center gap-2 text-sm">
              <Download className="h-4 w-4" /> Download Import Report
            </button>
            <button onClick={() => navigate('/vendors')} className="btn-primary text-sm">
              View Vendors
            </button>
            <button onClick={reset} className="btn-secondary text-sm">
              Upload Another File
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
