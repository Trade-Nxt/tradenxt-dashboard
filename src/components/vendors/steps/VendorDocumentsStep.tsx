import { useState, useEffect } from 'react'
import { Upload, FileText, X } from 'lucide-react'

interface Props {
  data: any
  onUpdate: (data: any, key: string) => void
}

const documentTypes = [
  { key: 'gst_certificate', label: 'GST Certificate', required: true },
  { key: 'pan_card', label: 'PAN Card', required: true },
  { key: 'cancelled_cheque', label: 'Cancelled Cheque', required: true },
  { key: 'agreement', label: 'Vendor Agreement', required: false },
]

export default function VendorDocumentsStep({ data, onUpdate }: Props) {
  const [documents, setDocuments] = useState(data.documents || [])

  useEffect(() => {
    onUpdate(documents, 'documents')
  }, [documents])

  const handleFileUpload = (type: string, file: File) => {
    const newDoc = {
      type,
      fileName: file.name,
      filePath: `/uploads/${file.name}`,
      uploadedAt: new Date().toISOString()
    }
    setDocuments([...documents.filter((d: any) => d.type !== type), newDoc])
  }

  const removeDocument = (type: string) => {
    setDocuments(documents.filter((d: any) => d.type !== type))
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Document Upload</h2>
        <p className="text-gray-600 mb-6">Upload required vendor documents</p>
      </div>

      <div className="space-y-4">
        {documentTypes.map(docType => {
          const existingDoc = documents.find((d: any) => d.type === docType.key)
          return (
            <div key={docType.key} className="border border-gray-200 rounded-lg p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-medium text-gray-900">
                  {docType.label}
                  {docType.required && <span className="text-red-500 ml-1">*</span>}
                </h3>
                {existingDoc && (
                  <button onClick={() => removeDocument(docType.key)} className="text-red-600 hover:text-red-800">
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              {existingDoc ? (
                <div className="flex items-center gap-3 p-3 bg-green-50 border border-green-200 rounded-lg">
                  <FileText className="h-5 w-5 text-green-600" />
                  <span className="text-sm text-green-800">{existingDoc.fileName}</span>
                  <span className="text-xs text-green-600">Uploaded</span>
                </div>
              ) : (
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                  <Upload className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                  <p className="text-sm text-gray-600 mb-2">Click to upload or drag and drop</p>
                  <p className="text-xs text-gray-500">PDF, JPG, PNG up to 10MB</p>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={e => { const f = e.target.files?.[0]; if (f) handleFileUpload(docType.key, f) }}
                    className="hidden"
                    id={`vendor-upload-${docType.key}`}
                  />
                  <label htmlFor={`vendor-upload-${docType.key}`} className="mt-3 inline-block btn-secondary cursor-pointer">
                    Choose File
                  </label>
                </div>
              )}
            </div>
          )
        })}
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <p className="text-sm text-blue-800">
          <strong>Note:</strong> Documents will be uploaded after vendor creation via the vendor management panel. This step stores metadata only.
        </p>
      </div>
    </div>
  )
}
