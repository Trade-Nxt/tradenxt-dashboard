import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Upload, CheckCircle, XCircle, Loader2, Download, ArrowLeft } from 'lucide-react'
import { api } from '@/services/api'

type Stage = 'upload' | 'review' | 'progress'

interface ValidationResult {
  validationId: string
  summary: { total: number; valid: number; errors: number }
  errors: { row: number; sku: string; filename: string; error: string }[]
}

interface JobStatus {
  jobId: string
  status: 'processing' | 'completed' | 'failed'
  total: number
  processed: number
  succeeded: number
  failed: number
  failures: { sku: string; filename: string; error: string }[]
}

export default function BulkImageUploadPage() {
  const navigate = useNavigate()
  const csvRef = useRef<HTMLInputElement>(null)
  const zipRef = useRef<HTMLInputElement>(null)

  const [stage, setStage] = useState<Stage>('upload')
  const [csvFile, setCsvFile] = useState<File | null>(null)
  const [zipFile, setZipFile] = useState<File | null>(null)
  const [validating, setValidating] = useState(false)
  const [validation, setValidation] = useState<ValidationResult | null>(null)
  const [jobStatus, setJobStatus] = useState<JobStatus | null>(null)
  const [error, setError] = useState('')

  const handleValidate = async () => {
    if (!csvFile || !zipFile) return setError('Please select both CSV and ZIP files')
    setError('')
    setValidating(true)
    console.log('[BulkUpload] CSV:', csvFile.name, csvFile.size, 'ZIP:', zipFile.name, zipFile.size)
    try {
      const formData = new FormData()
      formData.append('csv', csvFile)
      formData.append('zip', zipFile)
      console.log('[BulkUpload] Posting to /images/bulk-upload/validate')
      const res = await api.post('/images/bulk-upload/validate', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 120000
      })
      console.log('[BulkUpload] Response:', res.data)
      setValidation(res.data)
      setStage('review')
    } catch (err: any) {
      console.error('[BulkUpload] Error:', err.response?.status, err.response?.data, err.message)
      setError(err.response?.data?.error || err.message || 'Validation failed')
    } finally {
      setValidating(false)
    }
  }

  const handleExecute = async () => {
    if (!validation) return
    try {
      const res = await api.post('/images/bulk-upload/execute', { validationId: validation.validationId })
      const { jobId } = res.data
      setStage('progress')
      pollJob(jobId)
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to start upload')
    }
  }

  const pollJob = (jobId: string) => {
    const interval = setInterval(async () => {
      try {
        const res = await api.get(`/images/bulk-upload/${jobId}/status`)
        setJobStatus(res.data)
        if (res.data.status === 'completed' || res.data.status === 'failed') {
          clearInterval(interval)
        }
      } catch {
        clearInterval(interval)
      }
    }, 2000)
  }

  const downloadFailures = () => {
    if (!jobStatus?.failures.length) return
    const rows = ['SKU,Filename,Error', ...jobStatus.failures.map(f => `${f.sku},${f.filename},"${f.error}"`)]
    const blob = new Blob([rows.join('\n')], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'bulk_image_failures.csv'
    a.click()
  }

  const downloadValidationErrors = () => {
    if (!validation?.errors.length) return
    const rows = ['Row,SKU,Filename,Error', ...validation.errors.map(e => `${e.row},${e.sku},${e.filename},"${e.error}"`)]
    const blob = new Blob([rows.join('\n')], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'validation_errors.csv'
    a.click()
  }

  const progressPct = jobStatus ? Math.round((jobStatus.processed / jobStatus.total) * 100) : 0

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <button onClick={() => navigate('/products')} className="text-gray-500 hover:text-gray-700">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Bulk Image Upload</h1>
          <p className="text-gray-600">Upload product images in bulk using CSV + ZIP</p>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700 text-sm">{error}</div>
      )}

      {/* Stage 1: Upload */}
      {stage === 'upload' && (
        <div className="card p-6 space-y-6">
          <div>
            <h2 className="text-lg font-semibold mb-1">Instructions</h2>
            <ul className="text-sm text-gray-600 list-disc list-inside space-y-1">
              <li>CSV must have columns: <code className="bg-gray-100 px-1 rounded">sku</code>, <code className="bg-gray-100 px-1 rounded">filename</code>, <code className="bg-gray-100 px-1 rounded">isprimary</code></li>
              <li><code className="bg-gray-100 px-1 rounded">isprimary</code> must be <code className="bg-gray-100 px-1 rounded">true</code> or <code className="bg-gray-100 px-1 rounded">false</code> — one product can have multiple rows</li>
              <li>ZIP must contain all image files listed in the CSV</li>
              <li>Supported formats: JPG, JPEG, PNG</li>
              <li>Maximum 500 images per batch</li>
            </ul>
          </div>

          {/* Hidden file inputs outside any label */}
          <input ref={csvRef} type="file" accept=".csv" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) setCsvFile(f) }} />
          <input ref={zipRef} type="file" accept=".zip" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) setZipFile(f) }} />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm font-medium text-gray-700 mb-2">CSV File</p>
              <div
                role="button"
                tabIndex={0}
                onClick={() => csvRef.current?.click()}
                onKeyDown={e => e.key === 'Enter' && csvRef.current?.click()}
                className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${csvFile ? 'border-green-400 bg-green-50' : 'border-gray-300 hover:border-primary-400'}`}
              >
                <Upload className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                <p className="text-sm text-gray-600">{csvFile ? csvFile.name : 'Click to select CSV'}</p>
              </div>
            </div>

            <div>
              <p className="text-sm font-medium text-gray-700 mb-2">ZIP File</p>
              <div
                role="button"
                tabIndex={0}
                onClick={() => zipRef.current?.click()}
                onKeyDown={e => e.key === 'Enter' && zipRef.current?.click()}
                className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${zipFile ? 'border-green-400 bg-green-50' : 'border-gray-300 hover:border-primary-400'}`}
              >
                <Upload className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                <p className="text-sm text-gray-600">{zipFile ? zipFile.name : 'Click to select ZIP'}</p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleValidate}
            disabled={!csvFile || !zipFile || validating}
            className="btn-primary flex items-center gap-2 disabled:opacity-50"
          >
            {validating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            {validating ? 'Validating...' : 'Validate Files'}
          </button>
        </div>
      )}

      {/* Stage 2: Review */}
      {stage === 'review' && validation && (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-4">
            <div className="card p-4 text-center">
              <p className="text-2xl font-bold text-gray-900">{validation.summary.total}</p>
              <p className="text-sm text-gray-600">Total Rows</p>
            </div>
            <div className="card p-4 text-center">
              <p className="text-2xl font-bold text-green-600">{validation.summary.valid}</p>
              <p className="text-sm text-gray-600">Valid</p>
            </div>
            <div className="card p-4 text-center">
              <p className="text-2xl font-bold text-red-600">{validation.summary.errors}</p>
              <p className="text-sm text-gray-600">Errors</p>
            </div>
          </div>

          {validation.errors.length > 0 && (
            <div className="card p-4">
              <div className="flex justify-between items-center mb-3">
                <h3 className="font-semibold text-red-700">Validation Errors</h3>
                <button onClick={downloadValidationErrors} className="btn-secondary text-sm flex items-center gap-1">
                  <Download className="h-3 w-3" /> Download
                </button>
              </div>
              <div className="max-h-48 overflow-y-auto">
                {validation.errors.slice(0, 20).map((e, i) => (
                  <div key={i} className="text-sm py-1 border-b border-gray-100 last:border-0">
                    <span className="text-gray-500">Row {e.row}</span> · <span className="font-medium">{e.sku}</span> · {e.error}
                  </div>
                ))}
                {validation.errors.length > 20 && <p className="text-sm text-gray-500 mt-2">...and {validation.errors.length - 20} more</p>}
              </div>
            </div>
          )}

          <div className="flex gap-3">
            <button onClick={() => setStage('upload')} className="btn-secondary">Back</button>
            <button
              onClick={handleExecute}
              disabled={validation.summary.valid === 0}
              className="btn-primary disabled:opacity-50"
            >
              Upload {validation.summary.valid} Images
            </button>
          </div>
        </div>
      )}

      {/* Stage 3: Progress */}
      {stage === 'progress' && jobStatus && (
        <div className="card p-6 space-y-4">
          <div className="flex items-center gap-3">
            {jobStatus.status === 'processing' && <Loader2 className="h-5 w-5 animate-spin text-primary-600" />}
            {jobStatus.status === 'completed' && <CheckCircle className="h-5 w-5 text-green-600" />}
            {jobStatus.status === 'failed' && <XCircle className="h-5 w-5 text-red-600" />}
            <h2 className="text-lg font-semibold capitalize">{jobStatus.status}</h2>
          </div>

          <div className="w-full bg-gray-200 rounded-full h-3">
            <div
              className="bg-primary-600 h-3 rounded-full transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <p className="text-sm text-gray-600">{jobStatus.processed} / {jobStatus.total} processed</p>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-green-50 rounded-lg p-3 text-center">
              <p className="text-xl font-bold text-green-700">{jobStatus.succeeded}</p>
              <p className="text-sm text-green-600">Succeeded</p>
            </div>
            <div className="bg-red-50 rounded-lg p-3 text-center">
              <p className="text-xl font-bold text-red-700">{jobStatus.failed}</p>
              <p className="text-sm text-red-600">Failed</p>
            </div>
          </div>

          {jobStatus.status === 'completed' && jobStatus.failures.length > 0 && (
            <button onClick={downloadFailures} className="btn-secondary flex items-center gap-2">
              <Download className="h-4 w-4" /> Download Failure Report
            </button>
          )}

          {jobStatus.status === 'completed' && (
            <button onClick={() => navigate('/products')} className="btn-primary">Back to Products</button>
          )}
        </div>
      )}
    </div>
  )
}
