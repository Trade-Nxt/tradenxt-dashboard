import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, Eye } from 'lucide-react'
import { format } from 'date-fns'
import { vendorOnboardingApi } from '@/services/api'

const TABS = [
  { id: '', label: 'All' },
  { id: 'pending', label: 'Pending' },
  { id: 'under_review', label: 'Under Review' },
  { id: 'approved', label: 'Approved' },
  { id: 'rejected', label: 'Rejected' },
]

const STATUS_BADGE: Record<string, string> = {
  pending:      'bg-yellow-100 text-yellow-800',
  under_review: 'bg-blue-100 text-blue-800',
  approved:     'bg-green-100 text-green-800',
  rejected:     'bg-red-100 text-red-800',
}

const STATUS_LABEL: Record<string, string> = {
  pending: 'Pending', under_review: 'Under Review', approved: 'Approved', rejected: 'Rejected',
}

export default function VendorRequestsPage() {
  const navigate = useNavigate()
  const [requests, setRequests] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [pages, setPages] = useState(0)
  const [statusCounts, setStatusCounts] = useState<Record<string, number>>({})

  const fetchRequests = useCallback(async () => {
    try {
      setLoading(true)
      const res = await vendorOnboardingApi.getAll({
        status: activeTab || undefined,
        search: search || undefined,
        page,
        limit: 10,
      })
      setRequests(res.data.data || [])
      setTotal(res.data.pagination?.total || 0)
      setPages(res.data.pagination?.pages || 0)
      setStatusCounts(res.data.statusCounts || {})
    } catch {
      setRequests([])
    } finally {
      setLoading(false)
    }
  }, [activeTab, search, page])

  useEffect(() => { fetchRequests() }, [fetchRequests])

  const handleTabChange = (tab: string) => {
    setActiveTab(tab)
    setPage(1)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Onboarding Requests</h1>
        <p className="text-gray-600">Review and action vendor self-onboarding requests</p>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex -mb-px overflow-x-auto gap-1">
          {TABS.map(tab => (
            <button
              key={tab.id}
              onClick={() => handleTabChange(tab.id)}
              className={`px-4 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
                activeTab === tab.id
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {tab.label}
              {statusCounts[tab.id || 'all'] !== undefined && (
                <span className={`ml-2 px-2 py-0.5 rounded-full text-xs ${
                  activeTab === tab.id ? 'bg-primary-100 text-primary-700' : 'bg-gray-100 text-gray-600'
                }`}>
                  {statusCounts[tab.id || 'all']}
                </span>
              )}
            </button>
          ))}
        </nav>
      </div>

      {/* Search */}
      <div className="card p-4">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search by company name or email..."
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
          />
        </div>
      </div>

      {/* Table */}
      <div className="card">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                {['Request Code','Company Name','Client','Contact','Phone','Categories','Submitted On','Status','Actions'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loading ? (
                <tr><td colSpan={9} className="px-4 py-8 text-center">
                  <div className="flex justify-center"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-600" /></div>
                </td></tr>
              ) : requests.length === 0 ? (
                <tr><td colSpan={9} className="px-4 py-8 text-center text-gray-500">No requests found</td></tr>
              ) : requests.map(req => (
                <tr key={req._id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-sm font-mono font-medium text-gray-900">{req.requestCode}</td>
                  <td className="px-4 py-3 text-sm font-medium text-gray-900">{req.companyName}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">
                    {req.clientName
                      ? <span className="inline-flex px-2 py-0.5 text-xs font-medium rounded-full bg-purple-100 text-purple-800">{req.clientName}</span>
                      : <span className="text-gray-400 text-xs">TradeNXT ™</span>}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600">{req.email}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">{req.phone}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">{req.categoriesCount}</td>
                  <td className="px-4 py-3 text-sm text-gray-500">{format(new Date(req.submittedAt), 'MMM dd, yyyy')}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${STATUS_BADGE[req.status] || 'bg-gray-100 text-gray-800'}`}>
                      {STATUS_LABEL[req.status] || req.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => navigate(`/vendor-requests/${req._id}`)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-primary-100 text-primary-800 rounded-lg hover:bg-primary-200 text-xs font-medium transition-colors"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Review
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {pages > 1 && (
          <div className="px-4 py-3 border-t border-gray-200 flex items-center justify-between">
            <p className="text-sm text-gray-700">
              Showing {((page - 1) * 10) + 1}–{Math.min(page * 10, total)} of {total}
            </p>
            <div className="flex gap-2">
              <button onClick={() => setPage(p => p - 1)} disabled={page === 1}
                className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed text-sm">Previous</button>
              <button onClick={() => setPage(p => p + 1)} disabled={page === pages}
                className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed text-sm">Next</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
