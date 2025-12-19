import { useState, useEffect } from 'react'
import { Upload, FileText, X } from 'lucide-react'

interface DocumentsStepProps {
  data: any
  onUpdate: (data: any, key: string) => void
}

export default function DocumentsStep({ data, onUpdate }: DocumentsStepProps) {
  const [documents, setDocuments] = useState(data.documents || [])

  useEffect(() => {
    onUpdate(documents, 'documents')
  }, [documents, onUpdate])

  const handleFileUpload = (type: string, file: File) => {
    const newDoc = {
      type,
      fileName: file.name,
      filePath: `/uploads/${file.name}`, // This would be handled by backend
      uploadedAt: new Date().toISOString()
    }
    
    const updated = documents.filter(doc => doc.type !== type)
    setDocuments([...updated, newDoc])
  }

  const removeDocument = (type: string) => {
    setDocuments(documents.filter(doc => doc.type !== type))
  }

  const documentTypes = [
    { key: 'gst_certificate', label: 'GST Certificate', required: true },
    { key: 'pan_card', label: 'PAN Card', required: true },
    { key: 'agreement', label: 'Agreement', required: false }
  ]

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Document Upload</h2>
        <p className="text-gray-600 mb-6">Upload required business documents</p>
      </div>

      <div className="space-y-4">
        {documentTypes.map(docType => {
          const existingDoc = documents.find(doc => doc.type === docType.key)
          
          return (
            <div key={docType.key} className="border border-gray-200 rounded-lg p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-medium text-gray-900">
                  {docType.label}
                  {docType.required && <span className="text-red-500 ml-1">*</span>}
                </h3>
                {existingDoc && (
                  <button
                    onClick={() => removeDocument(docType.key)}
                    className="text-red-600 hover:text-red-800"
                  >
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
                  <p className="text-sm text-gray-600 mb-2">
                    Click to upload or drag and drop
                  </p>
                  <p className="text-xs text-gray-500">PDF, JPG, PNG up to 10MB</p>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      if (file) handleFileUpload(docType.key, file)
                    }}
                    className="hidden"
                    id={`upload-${docType.key}`}
                  />
                  <label
                    htmlFor={`upload-${docType.key}`}
                    className="mt-3 inline-block btn-secondary cursor-pointer"
                  >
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
          <strong>Note:</strong> All uploaded documents will be verified by our team. 
          Please ensure documents are clear and valid.
        </p>
      </div>
    </div>
  )
}