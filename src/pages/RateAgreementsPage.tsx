import { useEffect, useRef, useState } from 'react'
import { Upload, Trash2, Download, FileText } from 'lucide-react'
import { toast } from 'sonner'
import { rateAgreementsApi } from '@/services/api'

interface Contract {
  _id: string
  fileName: string
  url: string
  size: number
  uploadedBy?: { firstName: string; lastName: string }
  createdAt: string
}

export default function RateAgreementsPage() {
  const [contracts, setContracts] = useState<Contract[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const fetchContracts = async () => {
    try {
      const res = await rateAgreementsApi.getAll()
      setContracts(res.data?.data || [])
    } catch { toast.error('Failed to load contracts') }
    finally { setLoading(false) }
  }

  useEffect(() => { fetchContracts() }, [])

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    e.target.value = ''
    setUploading(true)
    try {
      await rateAgreementsApi.upload(file)
      toast.success('Agreement uploaded')
      fetchContracts()
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Upload failed')
    } finally { setUploading(false) }
  }

  const handleDelete = async (id: string) => {
    try {
      await rateAgreementsApi.remove(id)
      toast.success('Deleted')
      setContracts(prev => prev.filter(c => c._id !== id))
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Delete failed')
    }
  }

  const formatSize = (bytes: number) => {
    if (!bytes) return '—'
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Rate Agreements</h1>
          <p className="text-gray-600">Upload and manage vendor/client rate agreements</p>
        </div>
        <div>
          <input ref={fileRef} type="file" className="hidden" accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            onChange={handleUpload} />
          <button onClick={() => fileRef.current?.click()} disabled={uploading}
            className="btn-primary flex items-center gap-2 disabled:opacity-50">
            <Upload className="h-4 w-4" />
            {uploading ? 'Uploading...' : 'Upload Agreement'}
          </button>
        </div>
      </div>

      <div className="card">
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-600" />
          </div>
        ) : contracts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-gray-400">
            <FileText className="h-12 w-12 mb-3" />
            <p className="text-sm">No agreements uploaded yet</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  {['File Name', 'Size', 'Uploaded By', 'Date', 'Actions'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {contracts.map(c => (
                  <tr key={c._id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm font-medium text-gray-900 flex items-center gap-2">
                      <FileText className="h-4 w-4 text-gray-400 flex-shrink-0" />
                      {c.fileName}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">{formatSize(c.size)}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {c.uploadedBy ? `${c.uploadedBy.firstName} ${c.uploadedBy.lastName}` : '—'}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {new Date(c.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <div className="flex gap-3">
                        <a href={c.url} target="_blank" rel="noopener noreferrer"
                          className="text-primary-600 hover:text-primary-800" title="Download">
                          <Download className="h-4 w-4" />
                        </a>
                        <button onClick={() => handleDelete(c._id)}
                          className="text-red-500 hover:text-red-700" title="Delete">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
