import { useState, useEffect } from 'react'
import { Upload, FileText, X, Plus } from 'lucide-react'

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

const certificationOptions = [
  { value: 'fssai', label: 'FSSAI' },
  { value: 'iso', label: 'ISO' },
  { value: 'trade_license', label: 'Trade license' },
  { value: 'msme', label: 'MSME' },
  { value: 'import_export_code', label: 'Import export code' },
  { value: 'other_certification', label: 'Other certification' },
]

interface CertRow {
  id: number
  type: string
  file: File | null
}

export default function VendorDocumentsStep({ data, onUpdate }: Props) {
  const [documents, setDocuments] = useState(data.documents || [])
  const [certRows, setCertRows] = useState<CertRow[]>([{ id: Date.now(), type: '', file: null }])

  useEffect(() => {
    onUpdate(documents, 'documents')
  }, [documents])

  // Push certifications up to parent via _certifications key so CreateVendorPage can access them
  useEffect(() => {
    onUpdate(certRows.filter(r => r.type && r.file), '_certifications')
  }, [certRows])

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

  const addCertRow = () => {
    setCertRows(prev => [...prev, { id: Date.now(), type: '', file: null }])
  }

  const removeCertRow = (id: number) => {
    setCertRows(prev => prev.filter(r => r.id !== id))
  }

  const updateCertRow = (id: number, field: 'type' | 'file', value: string | File) => {
    setCertRows(prev => prev.map(r => r.id === id ? { ...r, [field]: value } : r))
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

      {/* Certifications section */}
      <div className="border-t border-gray-200 pt-6">
        <div className="mb-4">
          <h3 className="text-base font-semibold text-gray-900">Certifications</h3>
          <p className="text-sm text-gray-500 mt-0.5">Upload vendor certifications (FSSAI, ISO, Trade License, etc.)</p>
        </div>

        <div className="space-y-3">
          {certRows.map(row => (
            <div key={row.id} className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg">
              <select
                value={row.type}
                onChange={e => updateCertRow(row.id, 'type', e.target.value)}
                className="flex-shrink-0 w-52 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              >
                <option value="">Select type</option>
                {certificationOptions.map(o => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>

              <div className="flex-1 min-w-0">
                {row.file ? (
                  <div className="flex items-center gap-2 px-3 py-2 bg-green-50 border border-green-200 rounded-lg">
                    <FileText className="h-4 w-4 text-green-600 flex-shrink-0" />
                    <span className="text-sm text-green-800 truncate">{row.file.name}</span>
                  </div>
                ) : (
                  <div className="relative">
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={e => { const f = e.target.files?.[0]; if (f) updateCertRow(row.id, 'file', f) }}
                      className="hidden"
                      id={`cert-upload-${row.id}`}
                    />
                    <label
                      htmlFor={`cert-upload-${row.id}`}
                      className="flex items-center gap-2 px-3 py-2 border border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-primary-400 text-sm text-gray-500"
                    >
                      <Upload className="h-4 w-4" /> Choose file (PDF, JPG, PNG)
                    </label>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => removeCertRow(row.id)}
                className="flex-shrink-0 text-gray-400 hover:text-red-500 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={addCertRow}
          className="mt-3 flex items-center gap-2 text-sm text-primary-600 hover:text-primary-800 font-medium"
        >
          <Plus className="h-4 w-4" /> Add certification
        </button>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <p className="text-sm text-blue-800">
          <strong>Note:</strong> Standard documents (GST, PAN, Cheque) store metadata only and will be uploaded after vendor creation. Certifications selected above will be uploaded automatically after vendor creation.
        </p>
      </div>
    </div>
  )
}
