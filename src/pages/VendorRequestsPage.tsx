import { useState, useEffect, useCallback } from 'react'
import { Search, Download, FileText, Calendar, Filter } from 'lucide-react'
import { format } from 'date-fns'
import { api } from '@/services/api'

interface VendorCatalogRequest {
  _id: string
  vendorId: { _id: string; companyName: string; vendorCode: string }
  uploadedBy: { firstName: string; lastName: string; email: string }
  fileName: string
  fileUrl: string
  fileSize: number
  createdAt: string
}

interface Vendor {
  _id: string
  companyName: string
}

export default function VendorRequestsPage() {
  const [requests, setRequests] = useState<VendorCatalogRequest[]>([])
  const [vendors, setVendors] = useState<Vendor[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [vendorFilter, setVendorFilter] = useState('')

  const fetchRequests = useCallback(async () => {
    try {
      setLoading(true)
      const params: any = {}
      if (search) params.search = search
      if (vendorFilter) params.vendorId = vendorFilter
      const res = await api.get('/vendor-catalog-requests', { params })
      setRequests(res.data.data || [])
    } catch {
      setRequests([])
    } finally {
      setLoading(false)
    }
  }, [search, vendorFilter])

  const fetchVendors = useCallback(async () => {
    try {
      const res = await api.get('/vendors', { params: { limit: 100 } })
      setVendors(res.data.data || [])
    } catch {
      setVendors([])
    }
  }, [])

  useEffect(() => { fetchVendors() }, [fetchVendors])
  useEffect(() => { fetchRequests() }, [fetchRequests])

  const handleDownload = async (req: VendorCatalogRequest) => {
    try {
      const res = await api.get(`/vendor-catalog-requests/${req._id}/download`)
      const { url, fileName } = res.data.data
      const link = document.createElement('a')
      link.href = url
      link.download = fileName
      link.target = '_blank'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    } catch {
      // fallback
      window.open(req.fileUrl, '_blank')
    }
  }

  const formatSize = (bytes: number) => {
    if (!bytes) return ''
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB'
    return (bytes / 1048576).toFixed(1) + ' MB'
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <FileText className="h-7 w-7" />
          Vendor Requests
        </h1>
        <p className="text-gray-600 mt-1">Product catalog files uploaded by vendors</p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow mb-6 p-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-5 w-5" />
            <input
              type="text"
              placeholder="Search by file name or vendor..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
            <select
              value={vendorFilter}
              onChange={(e) => setVendorFilter(e.target.value)}
              className="pl-9 pr-8 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent appearance-none bg-white"
            >
              <option value="">All Vendors</option>
              {vendors.map((v) => (
                <option key={v._id} value={v._id}>{v.companyName}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500" />
          <p className="mt-2 text-gray-600">Loading...</p>
        </div>
      ) : requests.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <FileText className="mx-auto text-gray-400 h-12 w-12 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No vendor requests found</h3>
          <p className="text-gray-600">Vendor catalog uploads will appear here.</p>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">File Name</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Vendor</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Uploaded By</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Size</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {requests.map((req) => (
                  <tr key={req._id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <FileText className="h-5 w-5 text-gray-400" />
                        <span className="text-sm font-medium text-gray-900">{req.fileName}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-700">
                      {req.vendorId?.companyName || 'N/A'}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-700">
                      {req.uploadedBy ? `${req.uploadedBy.firstName} ${req.uploadedBy.lastName}` : 'N/A'}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-4 w-4" />
                        {format(new Date(req.createdAt), 'MMM dd, yyyy hh:mm a')}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      {formatSize(req.fileSize)}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => handleDownload(req)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-primary-100 text-primary-800 rounded-lg hover:bg-primary-200 text-sm font-medium transition-colors"
                      >
                        <Download className="h-4 w-4" />
                        Download
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
