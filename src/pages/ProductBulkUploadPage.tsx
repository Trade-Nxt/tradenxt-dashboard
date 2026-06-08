import { useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import * as XLSX from 'xlsx'
import { Upload, Download, FileSpreadsheet, CheckCircle, XCircle, SkipForward, ArrowLeft } from 'lucide-react'
import { productsApi } from '@/services/api'

interface UploadResult {
  message: string
  totalRows: number
  results: {
    success: { row: number; sku: string; name: string }[]
    skipped: { row: number; name: string; sku: string; reason: string }[]
    errors: { row: number; error: string; data: any }[]
  }
}

export default function ProductBulkUploadPage() {
  const navigate = useNavigate()
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<Record<string, any>[]>([])
  const [columns, setColumns] = useState<string[]>([])
  const [uploading, setUploading] = useState(false)
  const [result, setResult] = useState<UploadResult | null>(null)
  const [error, setError] = useState('')

  const handleFile = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setResult(null)
    setError('')
    const f = e.target.files?.[0]
    if (!f) return
    if (!f.name.endsWith('.xlsx')) {
      setError('Please select an .xlsx file')
      return
    }
    setFile(f)
    const reader = new FileReader()
    reader.onload = (evt) => {
      const wb = XLSX.read(evt.target?.result, { type: 'array' })
      const ws = wb.Sheets[wb.SheetNames[0]]
      const rows = XLSX.utils.sheet_to_json<Record<string, any>>(ws, { defval: '' })
      if (rows.length === 0) {
        setError('Excel file is empty')
        setFile(null)
        return
      }
      setColumns(Object.keys(rows[0]))
      setPreview(rows.slice(0, 50))
    }
    reader.readAsArrayBuffer(f)
  }, [])

  const handleUpload = async () => {
    if (!file) return
    setUploading(true)
    setError('')
    try {
      const res = await productsApi.uploadExcel(file)
      setResult(res.data)
    } catch (err: any) {
      setError(err.response?.data?.error || 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  const handleDownloadTemplate = async () => {
    try {
      const res = await productsApi.downloadTemplate()
      const url = window.URL.createObjectURL(new Blob([res.data]))
      const a = document.createElement('a')
      a.href = url
      a.download = 'product_upload_template.xlsx'
      a.click()
      window.URL.revokeObjectURL(url)
    } catch {
      setError('Failed to download template')
    }
  }

  const reset = () => {
    setFile(null)
    setPreview([])
    setColumns([])
    setResult(null)
    setError('')
  }

  return (
    <div className="space-y-6">
      <button onClick={() => navigate('/products')} className="flex items-center text-gray-600 hover:text-gray-900 text-sm">
        <ArrowLeft className="w-4 h-4 mr-1" /> Back to Products
      </button>

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Bulk Upload Products</h1>
          <p className="text-gray-600">Upload an Excel file to add products in bulk.</p>
        </div>
        <button onClick={handleDownloadTemplate} className="btn-secondary flex items-center gap-2">
          <Download className="w-4 h-4" /> Download Template
        </button>
      </div>

      {/* Result Summary */}
      {result && (
        <div className="card p-6">
          <h2 className="text-lg font-semibold mb-3">{result.message}</h2>
          <div className="flex gap-6 mb-4">
            <div className="flex items-center gap-2 text-green-700">
              <CheckCircle className="w-5 h-5" />
              <span className="font-medium">{result.results.success.length} added</span>
            </div>
            <div className="flex items-center gap-2 text-yellow-600">
              <SkipForward className="w-5 h-5" />
              <span className="font-medium">{result.results.skipped?.length || 0} skipped</span>
            </div>
            <div className="flex items-center gap-2 text-red-600">
              <XCircle className="w-5 h-5" />
              <span className="font-medium">{result.results.errors.length} failed</span>
            </div>
          </div>

          {result.results.skipped?.length > 0 && (
            <div className="mt-4">
              <h3 className="text-sm font-semibold text-yellow-700 mb-2">Skipped (duplicates):</h3>
              <div className="max-h-40 overflow-y-auto border rounded text-sm">
                <div className="flex flex-wrap gap-2 p-3">
                  {result.results.skipped.map((s, i) => (
                    <span key={i} className="bg-yellow-50 text-yellow-700 px-2 py-1 rounded text-xs">{s.name}</span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {result.results.errors.length > 0 && (
            <div className="mt-4">
              <h3 className="text-sm font-semibold text-red-700 mb-2">Errors:</h3>
              <div className="max-h-60 overflow-y-auto border rounded">
                <table className="w-full text-sm">
                  <thead className="bg-red-50 sticky top-0">
                    <tr>
                      <th className="text-left px-3 py-2">Row</th>
                      <th className="text-left px-3 py-2">Error</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.results.errors.map((e, i) => (
                      <tr key={i} className="border-t">
                        <td className="px-3 py-2">{e.row}</td>
                        <td className="px-3 py-2 text-red-600">{e.error}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <button onClick={reset} className="mt-4 btn-primary">
            Upload Another File
          </button>
        </div>
      )}

      {/* Upload Area */}
      {!result && (
        <>
          {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">{error}</div>}

          <div className="card border-2 border-dashed border-gray-300 p-10 text-center">
            <FileSpreadsheet className="w-12 h-12 text-gray-400 mx-auto mb-3" />
            <p className="text-gray-600 mb-2">{file ? file.name : 'Select an Excel (.xlsx) file to upload'}</p>
            <p className="text-gray-400 text-xs mb-4">Columns: Name, Category ID, Brand, Unit, Pack Size, Pack Label, Pack UOM, Base Price, MRP, GST Rate, HSN Code, Min Order Qty, Description, Is Active</p>
            <label className="inline-flex items-center gap-2 btn-primary cursor-pointer">
              <Upload className="w-4 h-4" /> {file ? 'Change File' : 'Select File'}
              <input type="file" accept=".xlsx" onChange={handleFile} className="hidden" />
            </label>
          </div>

          {/* Preview Table */}
          {preview.length > 0 && (
            <div className="card overflow-hidden">
              <div className="px-4 py-3 bg-gray-50 border-b flex items-center justify-between">
                <span className="text-sm font-medium text-gray-700">
                  Preview ({preview.length}{preview.length === 50 ? '+' : ''} rows)
                </span>
                <button
                  onClick={handleUpload}
                  disabled={uploading}
                  className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm disabled:opacity-50"
                >
                  {uploading ? 'Uploading...' : 'Confirm & Upload'}
                </button>
              </div>
              <div className="overflow-x-auto max-h-96">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 sticky top-0">
                    <tr>
                      <th className="text-left px-3 py-2 text-gray-500">#</th>
                      {columns.map(col => (
                        <th key={col} className="text-left px-3 py-2 text-gray-900">{col}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {preview.map((row, i) => (
                      <tr key={i} className="border-t hover:bg-gray-50">
                        <td className="px-3 py-2 text-gray-400">{i + 1}</td>
                        {columns.map(col => (
                          <td key={col} className="px-3 py-2 max-w-[200px] truncate">{String(row[col])}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
