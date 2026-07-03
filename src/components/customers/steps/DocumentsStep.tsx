import { useState, useEffect } from 'react'
import { Upload, FileText, X, Loader2, CheckCircle2 } from 'lucide-react'
import { api } from '@/services/api'

interface DocumentsStepProps {
  data: any
  onUpdate: (data: any, key: string) => void
}

const DOC_TYPES = [
  { key: 'gst_certificate', label: 'GST Certificate', required: true },
  { key: 'pan_card', label: 'PAN Card', required: true },
  { key: 'agreement', label: 'Agreement / Contract', required: false },
]

export default function DocumentsStep({ data, onUpdate }: DocumentsStepProps) {
  const [documents, setDocuments] = useState<any[]>(data.documents || [])
  const [uploading, setUploading] = useState<Record<string, boolean>>({})
  const [uploadError, setUploadError] = useState<Record<string, string>>({})

  const customerId = data._id || data.companyDetails?._id

  useEffect(() => {
    onUpdate(documents, 'documents')
  }, [documents])

  const handleFileSelect = async (type: string, file: File) => {
    setUploadError(prev => ({ ...prev, [type]: '' }))

    // If we have a saved customer ID, upload to S3 immediately
    if (customerId) {
      setUploading(prev => ({ ...prev, [type]: true }))
      try {
        const formData = new FormData()
        formData.append('document', file)
        formData.append('documentType', type)
        const res = await api.post(`/customers/${customerId}/documents`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        })
        const doc = res.data?.document
        const updated = documents.filter(d => d.type !== type)
        setDocuments([...updated, { type, fileName: doc?.fileName || file.name, filePath: doc?.filePath || '', uploadedAt: new Date().toISOString() }])
      } catch (err: any) {
        setUploadError(prev => ({ ...prev, [type]: err.response?.data?.error || 'Upload failed. Please try again.' }))
      } finally {
        setUploading(prev => ({ ...prev, [type]: false }))
      }
    } else {
      // Queue locally — will be uploaded after customer is created
      const updated = documents.filter(d => d.type !== type)
      setDocuments([...updated, { type, fileName: file.name, file, uploadedAt: new Date().toISOString() }])
    }
  }

  const removeDocument = (type: string) => {
    setDocuments(documents.filter(d => d.type !== type))
    setUploadError(prev => ({ ...prev, [type]: '' }))
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-1">Document Upload</h2>
        <p className="text-sm text-gray-500">Upload required business documents. Accepted formats: PDF, JPG, PNG (max 10MB each).</p>
      </div>

      <div className="space-y-4">
        {DOC_TYPES.map(docType => {
          const existing = documents.find(d => d.type === docType.key)
          const isUploading = uploading[docType.key]
          const error = uploadError[docType.key]

          return (
            <div key={docType.key} className="border border-gray-200 rounded-xl overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 bg-gray-50 border-b border-gray-200">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-gray-500" />
                  <span className="text-sm font-medium text-gray-800">
                    {docType.label}
                    {docType.required && <span className="text-red-500 ml-1">*</span>}
                  </span>
                </div>
                {existing && !isUploading && (
                  <button onClick={() => removeDocument(docType.key)} className="p-1 text-gray-400 hover:text-red-600 rounded transition-colors">
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="p-4">
                {isUploading ? (
                  <div className="flex items-center gap-3 py-2">
                    <Loader2 className="h-5 w-5 text-primary-600 animate-spin" />
                    <span className="text-sm text-gray-600">Uploading...</span>
                  </div>
                ) : existing ? (
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="h-5 w-5 text-green-500 shrink-0" />
                    <div>
                      <p className="text-sm font-medium text-gray-800">{existing.fileName}</p>
                      <p className="text-xs text-green-600">Uploaded successfully</p>
                    </div>
                  </div>
                ) : (
                  <label
                    htmlFor={`upload-${docType.key}`}
                    className="flex flex-col items-center justify-center gap-2 py-6 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-primary-400 hover:bg-primary-50 transition-colors"
                  >
                    <Upload className="h-6 w-6 text-gray-400" />
                    <div className="text-center">
                      <p className="text-sm text-gray-600 font-medium">Click to upload</p>
                      <p className="text-xs text-gray-400">PDF, JPG, PNG up to 10MB</p>
                    </div>
                    <input
                      id={`upload-${docType.key}`}
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      className="hidden"
                      onChange={e => {
                        const file = e.target.files?.[0]
                        if (file) handleFileSelect(docType.key, file)
                        e.target.value = ''
                      }}
                    />
                  </label>
                )}
                {error && <p className="text-xs text-red-600 mt-2">{error}</p>}
              </div>
            </div>
          )
        })}
      </div>

      {!customerId && (
        <div className="flex items-start gap-2 px-4 py-3 bg-amber-50 border border-amber-200 rounded-xl">
          <span className="text-amber-600 text-sm">ℹ</span>
          <p className="text-sm text-amber-800">
            Documents will be uploaded to S3 after the customer is saved. You can also upload them later from the customer profile.
          </p>
        </div>
      )}
    </div>
  )
}
