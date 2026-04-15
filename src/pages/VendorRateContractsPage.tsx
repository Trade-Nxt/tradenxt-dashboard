import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Search, Eye, CheckCircle, XCircle, RefreshCw, Trash2, FileText, AlertTriangle, Clock, Building2 } from 'lucide-react'
import { toast } from 'sonner'
import { vendorRateContractsApi, vendorsApi } from '@/services/api'

interface Contract {
  _id: string
  contractNumber: string
  vendorId: { _id: string; companyName: string; vendorCode: string }
  title: string
  items: Array<{ productId: { name: string; sku: string }; lockedPrice: number; unit: string }>
  validFrom: string
  validTo: string
  version: number
  status: string
  paymentTerms: string
  createdAt: string
}

interface Stats {
  total: number; active: number; draft: number; expired: number; expiringSoon: number; vendorsWithContracts: number
}

export default function VendorRateContractsPage() {
  const navigate = useNavigate()
  const [contracts, setContracts] = useState<Contract[]>([])
  const [vendors, setVendors] = useState<any[]>([])
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)
  const [vendorFilter, setVendorFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [pages, setPages] = useState(0)
  const [terminateId, setTerminateId] = useState<string | null>(null)
  const [terminateReason, setTerminateReason] = useState('')

  useEffect(() => {
    vendorsApi.getAll({ limit: 200, status: 'active' }).then(res => setVendors(res.data?.data || []))
    loadStats()
  }, [])

  useEffect(() => { fetchContracts() }, [page, vendorFilter, statusFilter, search])

  const loadStats = () => vendorRateContractsApi.getStats().then(res => setStats(res.data?.data || null)).catch(() => {})

  const fetchContracts = async () => {
    try {
      setLoading(true)
      const params: any = { page, limit: 15 }
      if (vendorFilter) params.vendorId = vendorFilter
      if (statusFilter) params.status = statusFilter
      if (search) params.search = search
      const res = await vendorRateContractsApi.getAll(params)
      setContracts(res.data?.data || [])
      setTotal(res.data?.pagination?.total || 0)
      setPages(res.data?.pagination?.pages || 0)
    } catch { toast.error('Failed to load contracts') }
    finally { setLoading(false) }
  }

  const handleApprove = async (id: string) => {
    try {
      await vendorRateContractsApi.approve(id)
      toast.success('Contract approved & activated')
      fetchContracts(); loadStats()
    } catch (err: any) { toast.error(err.response?.data?.error || 'Failed to approve') }
  }

  const handleTerminate = async () => {
    if (!terminateId || !terminateReason.trim()) { toast.error('Reason is required'); return }
    try {
      await vendorRateContractsApi.terminate(terminateId, terminateReason)
      toast.success('Contract terminated')
      setTerminateId(null); setTerminateReason('')
      fetchContracts(); loadStats()
    } catch (err: any) { toast.error(err.response?.data?.error || 'Failed to terminate') }
  }

  const handleDelete = async (id: string) => {
    try {
      await vendorRateContractsApi.remove(id)
      toast.success('Draft deleted')
      fetchContracts(); loadStats()
    } catch (err: any) { toast.error(err.response?.data?.error || 'Failed to delete') }
  }

  const statusBadge = (s: string) => {
    const map: Record<string, string> = {
      draft: 'bg-gray-100 text-gray-700',
      pending_approval: 'bg-yellow-100 text-yellow-800',
      active: 'bg-green-100 text-green-800',
      expired: 'bg-red-100 text-red-700',
      terminated: 'bg-red-100 text-red-800',
      superseded: 'bg-purple-100 text-purple-700'
    }
    return <span className={`inline-flex px-2 py-0.5 text-xs font-semibold rounded-full ${map[s] || 'bg-gray-100 text-gray-600'}`}>{s.replace('_', ' ').toUpperCase()}</span>
  }

  const daysUntilExpiry = (d: string) => {
    const diff = Math.ceil((new Date(d).getTime() - Date.now()) / 86400000)
    return diff
  }

  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Vendor Rate Contracts</h1>
          <p className="text-gray-600">Long-term negotiated pricing agreements</p>
        </div>
        <button onClick={() => navigate('/vendor-rate-contracts/create')} className="btn-primary flex items-center gap-2">
          <Plus className="h-4 w-4" /> New Contract
        </button>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
          {[
            { label: 'Total', value: stats.total, icon: FileText, color: 'text-primary-600', bg: 'bg-primary-50' },
            { label: 'Active', value: stats.active, icon: CheckCircle, color: 'text-green-600', bg: 'bg-green-50' },
            { label: 'Draft', value: stats.draft, icon: Clock, color: 'text-gray-600', bg: 'bg-gray-50' },
            { label: 'Expired', value: stats.expired, icon: XCircle, color: 'text-red-600', bg: 'bg-red-50' },
            { label: 'Expiring Soon', value: stats.expiringSoon, icon: AlertTriangle, color: 'text-yellow-600', bg: 'bg-yellow-50' },
            { label: 'Vendors', value: stats.vendorsWithContracts, icon: Building2, color: 'text-purple-600', bg: 'bg-purple-50' },
          ].map((s, i) => (
            <div key={i} className="card p-3 flex items-center gap-3">
              <div className={`${s.bg} p-2 rounded-lg`}><s.icon className={`h-4 w-4 ${s.color}`} /></div>
              <div>
                <p className="text-xs text-gray-500">{s.label}</p>
                <p className="text-lg font-bold text-gray-900">{s.value}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Filters */}
      <div className="card p-4 flex flex-wrap gap-4">
        <div className="flex-1 min-w-[200px] relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input type="text" placeholder="Search by contract # or title..." value={search}
            onChange={e => { setSearch(e.target.value); setPage(1) }}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm" />
        </div>
        <select value={vendorFilter} onChange={e => { setVendorFilter(e.target.value); setPage(1) }}
          className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm">
          <option value="">All Vendors</option>
          {vendors.map(v => <option key={v._id} value={v._id}>{v.companyName}</option>)}
        </select>
        <select value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1) }}
          className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm">
          <option value="">All Status</option>
          {['draft', 'pending_approval', 'active', 'expired', 'terminated', 'superseded'].map(s => (
            <option key={s} value={s}>{s.replace('_', ' ').toUpperCase()}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="card">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                {['Contract #', 'Vendor', 'Title', 'Items', 'Validity', 'Expiry', 'Version', 'Payment', 'Status', 'Actions'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loading ? (
                <tr><td colSpan={10} className="px-6 py-8 text-center">
                  <div className="flex justify-center"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-600" /></div>
                </td></tr>
              ) : contracts.length === 0 ? (
                <tr><td colSpan={10} className="px-6 py-8 text-center text-gray-500">No contracts found</td></tr>
              ) : contracts.map(c => {
                const days = daysUntilExpiry(c.validTo)
                return (
                  <tr key={c._id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm font-medium text-primary-600">{c.contractNumber}</td>
                    <td className="px-4 py-3 text-sm">
                      <div className="font-medium text-gray-900">{c.vendorId?.companyName}</div>
                      <div className="text-xs text-gray-500">{c.vendorId?.vendorCode}</div>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-900 max-w-[200px] truncate">{c.title}</td>
                    <td className="px-4 py-3 text-sm">
                      <span className="inline-flex px-1.5 py-0.5 text-xs bg-blue-50 text-blue-700 rounded">{c.items.length} item{c.items.length !== 1 ? 's' : ''}</span>
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <div className="text-xs text-gray-700">{formatDate(c.validFrom)}</div>
                      <div className="text-xs text-gray-500">to {formatDate(c.validTo)}</div>
                    </td>
                    <td className="px-4 py-3 text-sm">
                      {c.status === 'active' && days > 0 ? (
                        <span className={`text-xs font-medium ${days <= 7 ? 'text-red-600' : days <= 30 ? 'text-yellow-600' : 'text-green-600'}`}>
                          {days}d left
                        </span>
                      ) : c.status === 'active' && days <= 0 ? (
                        <span className="text-xs font-medium text-red-600">Expired</span>
                      ) : <span className="text-xs text-gray-400">—</span>}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">v{c.version}</td>
                    <td className="px-4 py-3 text-sm text-gray-700">{c.paymentTerms}</td>
                    <td className="px-4 py-3">{statusBadge(c.status)}</td>
                    <td className="px-4 py-3 text-sm">
                      <div className="flex gap-1.5">
                        <button onClick={() => navigate(`/vendor-rate-contracts/${c._id}`)} className="text-primary-600 hover:text-primary-900" title="View">
                          <Eye className="h-4 w-4" />
                        </button>
                        {(c.status === 'draft' || c.status === 'pending_approval') && (
                          <button onClick={() => handleApprove(c._id)} className="text-green-600 hover:text-green-800" title="Approve">
                            <CheckCircle className="h-4 w-4" />
                          </button>
                        )}
                        {c.status === 'active' && (
                          <>
                            <button onClick={() => navigate(`/vendor-rate-contracts/revise/${c._id}`)} className="text-blue-600 hover:text-blue-800" title="Revise">
                              <RefreshCw className="h-4 w-4" />
                            </button>
                            <button onClick={() => setTerminateId(c._id)} className="text-red-600 hover:text-red-800" title="Terminate">
                              <XCircle className="h-4 w-4" />
                            </button>
                          </>
                        )}
                        {c.status === 'draft' && (
                          <button onClick={() => handleDelete(c._id)} className="text-red-600 hover:text-red-900" title="Delete">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {pages > 1 && (
          <div className="px-6 py-3 border-t border-gray-200 flex items-center justify-between">
            <div className="text-sm text-gray-700">Showing {((page - 1) * 15) + 1} to {Math.min(page * 15, total)} of {total}</div>
            <div className="flex gap-2">
              <button onClick={() => setPage(page - 1)} disabled={page === 1} className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed">Previous</button>
              <button onClick={() => setPage(page + 1)} disabled={page === pages} className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed">Next</button>
            </div>
          </div>
        )}
      </div>

      {/* Terminate Modal */}
      {terminateId && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-xl font-bold mb-4 text-gray-900">Terminate Contract</h2>
            <p className="text-gray-600 mb-4">This will immediately end the contract. Provide a reason:</p>
            <textarea value={terminateReason} onChange={e => setTerminateReason(e.target.value)} rows={3} placeholder="Termination reason..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 mb-4" />
            <div className="flex gap-4">
              <button onClick={() => { setTerminateId(null); setTerminateReason('') }} className="btn-secondary flex-1">Cancel</button>
              <button onClick={handleTerminate} className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg flex-1">Terminate</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
