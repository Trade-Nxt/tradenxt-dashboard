import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Download, Upload, CheckCircle2, XCircle, FileSpreadsheet } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/services/api'

interface SuccessRow { row: number; sku: string; assignedCount: number }
interface ErrorRow { row: number; sku?: string; error: string }

export default function ProductBulkVisibilityPage() {
  const navigate = useNavigate()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [result, setResult] = useState<{ message: string; results: { success: SuccessRow[]; errors: ErrorRow[] } } | null>(null)

  const handleDownloadTemplate = async () => {
    try {
      const res = await api.get('/products/bulk-visibility-template', { responseType: 'blob' })
      const url = URL.createObjectURL(res.data)
      const a = document.createElement('a')
      a.href = url
      a.download = 'bulk_visibility_template.xlsx'
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      toast.error('Failed to download template')
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] || null
    setFile(f)
    setResult(null)
  }

  const handleUpload = async () => {
    if (!file) return
    const formData = new FormData()
    formData.append('file', file)
    try {
      setUploading(true)
      const res = await api.post('/products/bulk-visibility-upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      setResult(res.data)
      toast.success(res.data.message)
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  const reset = () => {
    setFile(null)
    setResult(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  return (
    <div className="space-y-6">
      <button onClick={() => navigate('/products')} className="flex items-center text-gray-600 hover:text-gray-900">
        <ArrowLeft className="h-4 w-4 mr-2" />Back to Products
      </button>

      <div>
        <h1 className="text-2xl font-bold text-gray-900">Bulk Client Visibility</h1>
        <p className="text-sm text-gray-500 mt-0.5">Upload an Excel file to set client visibility for multiple products at once.</p>
      </div>

      {/* Instructions + template */}
      <div className="card p-5 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-gray-800 mb-2">How it works</p>
            <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside">
              <li>Column 1 — <span className="font-mono text-xs bg-gray-100 px-1 rounded">Product SKU</span>: the product's SKU (unique identifier)</li>
              <li>Column 2 — <span className="font-mono text-xs bg-gray-100 px-1 rounded">Client Customer Codes</span>: comma-separated customer codes</li>
              <li>Each row <strong>replaces</strong> the full visibility list for that product</li>
              <li>Clients not listed will be unassigned from that product</li>
              <li>The <strong>Customer Reference</strong> sheet in the template lists all customer codes — use it as a lookup, it's ignored on upload</li>
            </ul>
          </div>
          <button
            onClick={handleDownloadTemplate}
            className="btn-secondary flex items-center gap-2 text-sm shrink-0"
          >
            <Download className="h-4 w-4" />Download Template
          </button>
        </div>
      </div>

      {/* Upload area */}
      <div className="card p-5 space-y-4">
        <p className="text-sm font-semibold text-gray-800">Upload File</p>

        <label
          className={`flex flex-col items-center justify-center gap-2 border-2 border-dashed rounded-xl py-10 cursor-pointer transition-colors ${
            file ? 'border-primary-400 bg-primary-50' : 'border-gray-300 hover:border-primary-400 hover:bg-gray-50'
          }`}
        >
          <FileSpreadsheet className={`h-8 w-8 ${file ? 'text-primary-500' : 'text-gray-400'}`} />
          {file ? (
            <p className="text-sm font-medium text-primary-700">{file.name}</p>
          ) : (
            <p className="text-sm text-gray-500">Click to select an <strong>.xlsx</strong> file</p>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx"
            onChange={handleFileChange}
            className="hidden"
          />
        </label>

        <div className="flex gap-3">
          <button
            onClick={handleUpload}
            disabled={!file || uploading}
            className="btn-primary flex items-center gap-2 disabled:opacity-50"
          >
            <Upload className="h-4 w-4" />
            {uploading ? 'Uploading...' : 'Upload & Apply'}
          </button>
          {(file || result) && (
            <button onClick={reset} className="btn-secondary">Reset</button>
          )}
        </div>
      </div>

      {/* Results */}
      {result && (
        <div className="space-y-4">
          {/* Summary */}
          <div className="card p-4 flex items-center gap-6">
            <div className="flex items-center gap-2 text-emerald-700">
              <CheckCircle2 className="h-5 w-5" />
              <span className="text-sm font-semibold">{result.results.success.length} products updated</span>
            </div>
            {result.results.errors.length > 0 && (
              <div className="flex items-center gap-2 text-red-600">
                <XCircle className="h-5 w-5" />
                <span className="text-sm font-semibold">{result.results.errors.length} failed</span>
              </div>
            )}
          </div>

          {/* Success table */}
          {result.results.success.length > 0 && (
            <div className="card overflow-hidden">
              <div className="px-4 py-3 bg-emerald-50 border-b border-emerald-100">
                <p className="text-sm font-semibold text-emerald-800">Updated Products</p>
              </div>
              <table className="min-w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Row</th>
                    <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500 uppercase">SKU</th>
                    <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Clients Assigned</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {result.results.success.map((r, i) => (
                    <tr key={i} className="hover:bg-gray-50">
                      <td className="px-4 py-2 text-sm text-gray-500">{r.row}</td>
                      <td className="px-4 py-2 text-sm font-mono text-gray-800">{r.sku}</td>
                      <td className="px-4 py-2 text-sm text-emerald-700 font-medium">{r.assignedCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Error table */}
          {result.results.errors.length > 0 && (
            <div className="card overflow-hidden">
              <div className="px-4 py-3 bg-red-50 border-b border-red-100">
                <p className="text-sm font-semibold text-red-800">Errors</p>
              </div>
              <table className="min-w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Row</th>
                    <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500 uppercase">SKU</th>
                    <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Error</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {result.results.errors.map((r, i) => (
                    <tr key={i} className="hover:bg-red-50">
                      <td className="px-4 py-2 text-sm text-gray-500">{r.row}</td>
                      <td className="px-4 py-2 text-sm font-mono text-gray-800">{r.sku || '—'}</td>
                      <td className="px-4 py-2 text-sm text-red-600">{r.error}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
