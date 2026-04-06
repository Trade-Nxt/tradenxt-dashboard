import { useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import * as XLSX from 'xlsx'
import { Upload, Download, FileSpreadsheet, CheckCircle, XCircle, SkipForward, ArrowLeft, Layers } from 'lucide-react'
import { combinedUploadApi } from '@/services/api'

interface UploadResult {
  message: string
  totalRows: number
  results: {
    categories: { created: number; skipped: number; errors: { row: number; error: string; data: any }[] }
    products: { created: number; skipped: number; errors: { row: number; error: string; data: any }[] }
  }
}

export default function CombinedBulkUploadPage() {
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
      setPreview(rows)
    }
    reader.readAsArrayBuffer(f)
  }, [])

  const handleUpload = async () => {
    if (!file) return
    setUploading(true)
    setError('')
    try {
      const res = await combinedUploadApi.uploadExcel(file)
      setResult(res.data)
    } catch (err: any) {
      setError(err.response?.data?.error || 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  const handleDownloadTemplate = async () => {
    try {
      const res = await combinedUploadApi.downloadTemplate()
      const url = window.URL.createObjectURL(new Blob([res.data]))
      const a = document.createElement('a')
      a.href = url
      a.download = 'combined_upload_template.xlsx'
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

  const allErrors = [
    ...(result?.results.categories.errors || []).map(e => ({ ...e, type: 'Category' })),
    ...(result?.results.products.errors || []).map(e => ({ ...e, type: 'Product' })),
  ]

  return (
    <div className="space-y-6">
      <button onClick={() => navigate('/categories')} className="flex items-center text-gray-600 hover:text-gray-900 text-sm">
        <ArrowLeft className="w-4 h-4 mr-1" /> Back to Categories
      </button>

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Combined Bulk Upload</h1>
          <p className="text-gray-600">Upload categories &amp; products together from a single Excel file.</p>
        </div>
        <button onClick={handleDownloadTemplate} className="btn-secondary flex items-center gap-2">
          <Download className="w-4 h-4" /> Download Template
        </button>
      </div>

      {/* Result Summary */}
      {result && (
        <div className="card p-6">
          <h2 className="text-lg font-semibold mb-3">{result.message}</h2>

          <div className="grid grid-cols-2 gap-4 mb-4">
            {/* Categories summary */}
            <div className="border rounded-lg p-4">
              <h3 className="text-sm font-semibold text-gray-700 mb-2 flex items-center gap-1"><Layers className="w-4 h-4" /> Categories</h3>
              <div className="flex gap-4">
                <span className="flex items-center gap-1 text-green-700 text-sm"><CheckCircle className="w-4 h-4" />{result.results.categories.created} created</span>
                <span className="flex items-center gap-1 text-yellow-600 text-sm"><SkipForward className="w-4 h-4" />{result.results.categories.skipped} skipped</span>
                <span className="flex items-center gap-1 text-red-600 text-sm"><XCircle className="w-4 h-4" />{result.results.categories.errors.length} failed</span>
              </div>
            </div>
            {/* Products summary */}
            <div className="border rounded-lg p-4">
              <h3 className="text-sm font-semibold text-gray-700 mb-2 flex items-center gap-1"><Layers className="w-4 h-4" /> Products</h3>
              <div className="flex gap-4">
                <span className="flex items-center gap-1 text-green-700 text-sm"><CheckCircle className="w-4 h-4" />{result.results.products.created} created</span>
                <span className="flex items-center gap-1 text-yellow-600 text-sm"><SkipForward className="w-4 h-4" />{result.results.products.skipped} skipped</span>
                <span className="flex items-center gap-1 text-red-600 text-sm"><XCircle className="w-4 h-4" />{result.results.products.errors.length} failed</span>
              </div>
            </div>
          </div>

          {allErrors.length > 0 && (
            <div className="mt-4">
              <h3 className="text-sm font-semibold text-red-700 mb-2">Errors:</h3>
              <div className="max-h-60 overflow-y-auto border rounded">
                <table className="w-full text-sm">
                  <thead className="bg-red-50 sticky top-0">
                    <tr>
                      <th className="text-left px-3 py-2">Row</th>
                      <th className="text-left px-3 py-2">Type</th>
                      <th className="text-left px-3 py-2">Error</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allErrors.map((e, i) => (
                      <tr key={i} className="border-t">
                        <td className="px-3 py-2">{e.row}</td>
                        <td className="px-3 py-2">{e.type}</td>
                        <td className="px-3 py-2 text-red-600">{e.error}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <button onClick={reset} className="mt-4 btn-primary">Upload Another File</button>
        </div>
      )}

      {/* Upload Area */}
      {!result && (
        <>
          {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">{error}</div>}

          <div className="card border-2 border-dashed border-gray-300 p-10 text-center">
            <FileSpreadsheet className="w-12 h-12 text-gray-400 mx-auto mb-3" />
            <p className="text-gray-600 mb-2">{file ? file.name : 'Select an Excel (.xlsx) file to upload'}</p>
            <p className="text-gray-400 text-xs mb-4">Columns: Category_ID, Level_1, Level_2, Level_3, Level_4_Variant, UOM, Typical_Package, Target_Segment, HSN_Code</p>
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
                  Preview ({preview.length} rows)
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
