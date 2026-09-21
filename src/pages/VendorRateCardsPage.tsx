import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Plus, Edit, Trash2, XCircle, Package, Building2, TrendingUp, AlertTriangle, Clock } from 'lucide-react'
import { toast } from 'sonner'
import { vendorRateCardsApi, vendorsApi } from '@/services/api'

interface RateCard {
  _id: string
  vendorId: { _id: string; companyName: string; vendorCode: string }
  productId: { _id: string; name: string; sku: string; images?: Array<{ url: string }>; pricing?: { basePrice?: number } }
  basePrice: number
  unit: string
  gstRate: number
  hsnCode?: string
  moq: number
  leadTimeDays: number
  validFrom: string
  validTo: string
  status: 'active' | 'inactive'
  notes?: string
  createdBy?: { firstName: string; lastName: string }
}

interface Stats {
  total: number
  active: number
  inactive: number
  expired: number
  expiringSoon: number
  vendorsWithRateCards: number
}

function isExpiringSoon(validTo: string) {
  const days = Math.ceil((new Date(validTo).getTime() - Date.now()) / 86400000)
  return days >= 0 && days <= 30
}

function isExpired(validTo: string) {
  return new Date(validTo) < new Date()
}

function formatDate(d: string) {
  return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

export default function VendorRateCardsPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const preselectedVendor = searchParams.get('vendorId') || ''

  const [rateCards, setRateCards] = useState<RateCard[]>([])
  const [vendors, setVendors] = useState<any[]>([])
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)
  const [vendorFilter, setVendorFilter] = useState(preselectedVendor)
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [pages, setPages] = useState(0)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  useEffect(() => {
    vendorsApi.getAll({ limit: 200, status: 'active' }).then(res => setVendors(res.data?.data || [])).catch(() => {})
    refreshStats()
  }, [])

  useEffect(() => { fetchRateCards() }, [page, vendorFilter, statusFilter])

  const refreshStats = () =>
    vendorRateCardsApi.getStats().then(res => setStats(res.data?.data || null)).catch(() => {})

  const fetchRateCards = async () => {
    try {
      setLoading(true)
      const params: any = { page, limit: 15 }
      if (vendorFilter) params.vendorId = vendorFilter
      if (statusFilter) params.status = statusFilter
      const res = await vendorRateCardsApi.getAll(params)
      setRateCards(res.data?.data || [])
      setTotal(res.data?.pagination?.total || 0)
      setPages(res.data?.pagination?.pages || 0)
    } catch { toast.error('Failed to load rate cards') }
    finally { setLoading(false) }
  }

  const handleDeactivate = async (id: string) => {
    try {
      await vendorRateCardsApi.deactivate(id)
      toast.success('Rate card deactivated')
      fetchRateCards(); refreshStats()
    } catch (err: any) { toast.error(err.response?.data?.error || 'Failed') }
  }

  const handleDelete = async () => {
    if (!deleteId) return
    try {
      await vendorRateCardsApi.remove(deleteId)
      toast.success('Rate card deleted')
      setDeleteId(null); fetchRateCards(); refreshStats()
    } catch (err: any) { toast.error(err.response?.data?.error || 'Failed') }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Vendor Rate Cards</h1>
          <p className="text-gray-500 text-sm mt-0.5">Negotiated prices between TradeNXT and vendors — used when assigning orders</p>
        </div>
        <button onClick={() => navigate('/vendor-rate-cards/create')} className="btn-primary flex items-center gap-2">
          <Plus className="h-4 w-4" /> Add Rate Card
        </button>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Total', value: stats.total, icon: Package, color: 'text-primary-600', bg: 'bg-primary-50' },
            { label: 'Active', value: stats.active, icon: TrendingUp, color: 'text-green-600', bg: 'bg-green-50' },
            { label: 'Expiring in 30d', value: stats.expiringSoon, icon: AlertTriangle, color: 'text-amber-600', bg: 'bg-amber-50' },
            { label: 'Vendors Covered', value: stats.vendorsWithRateCards, icon: Building2, color: 'text-purple-600', bg: 'bg-purple-50' },
          ].map((s, i) => (
            <div key={i} className="card p-4 flex items-center gap-3">
              <div className={`${s.bg} p-2.5 rounded-lg`}><s.icon className={`h-5 w-5 ${s.color}`} /></div>
              <div><p className="text-xs text-gray-500">{s.label}</p><p className="text-xl font-bold text-gray-900">{s.value}</p></div>
            </div>
          ))}
        </div>
      )}

      {/* Filters */}
      <div className="card p-4 flex flex-wrap gap-3">
        <select value={vendorFilter} onChange={e => { setVendorFilter(e.target.value); setPage(1) }}
          className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 text-sm">
          <option value="">All Vendors</option>
          {vendors.map(v => <option key={v._id} value={v._id}>{v.companyName} ({v.vendorCode})</option>)}
        </select>
        <select value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1) }}
          className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 text-sm">
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
        {(vendorFilter || statusFilter) && (
          <button onClick={() => { setVendorFilter(''); setStatusFilter(''); setPage(1) }}
            className="px-3 py-2 text-sm text-gray-500 hover:text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50">
            Clear
          </button>
        )}
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <table className="w-full divide-y divide-gray-200 table-fixed">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase w-[18%]">Vendor</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase w-[20%]">Product / SKU</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase w-[16%]">Negotiated Price</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase w-[8%]">GST</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase w-[6%]">MOQ</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase w-[6%]">Lead</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase w-[14%]">Validity</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase w-[8%]">Status</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase w-[4%]"></th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {loading ? (
              <tr><td colSpan={9} className="px-6 py-10 text-center">
                <div className="flex justify-center"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-600" /></div>
              </td></tr>
            ) : rateCards.length === 0 ? (
              <tr><td colSpan={9} className="px-6 py-10 text-center text-gray-500">No rate cards found</td></tr>
            ) : rateCards.map(rc => {
              const expiring = rc.status === 'active' && isExpiringSoon(rc.validTo) && !isExpired(rc.validTo)
              const expired = isExpired(rc.validTo)
              const stdPrice = rc.productId?.pricing?.basePrice ?? null
              return (
                <tr key={rc._id} className="hover:bg-gray-50">
                  <td className="px-3 py-3 text-xs">
                    <div className="font-medium text-gray-900 truncate">{rc.vendorId?.companyName}</div>
                    <div className="text-gray-400">{rc.vendorId?.vendorCode}</div>
                  </td>
                  <td className="px-3 py-3 text-xs">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 bg-gray-100 rounded flex-shrink-0 flex items-center justify-center overflow-hidden">
                        {rc.productId?.images?.[0]?.url
                          ? <img src={rc.productId.images[0].url} alt="" className="w-full h-full object-contain p-0.5" />
                          : <Package className="w-3.5 h-3.5 text-gray-400" />}
                      </div>
                      <div className="min-w-0">
                        <div className="font-medium text-gray-900 truncate">{rc.productId?.name}</div>
                        <div className="text-gray-400">{rc.productId?.sku}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3 text-xs">
                    <div className="font-semibold text-gray-900">₹{rc.basePrice.toLocaleString()}<span className="font-normal text-gray-400">/{rc.unit}</span></div>
                    {stdPrice != null && (
                      <div className={`text-xs mt-0.5 ${rc.basePrice < stdPrice ? 'text-green-600' : 'text-orange-500'}`}>
                        std: ₹{stdPrice.toLocaleString()}
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-3 text-xs text-gray-600">{rc.gstRate}%</td>
                  <td className="px-3 py-3 text-xs text-gray-600">{rc.moq}</td>
                  <td className="px-3 py-3 text-xs text-gray-600">{rc.leadTimeDays}d</td>
                  <td className="px-3 py-3 text-xs">
                    <div className="text-gray-700">{formatDate(rc.validFrom)}</div>
                    <div className={`mt-0.5 flex items-center gap-1 ${expired ? 'text-red-500' : expiring ? 'text-amber-600' : 'text-gray-400'}`}>
                      {expiring && <Clock className="h-3 w-3" />}
                      → {formatDate(rc.validTo)}
                      {expiring && <span className="font-medium">expiring soon</span>}
                      {expired && <span className="font-medium">expired</span>}
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <span className={`inline-flex px-1.5 py-0.5 text-xs font-semibold rounded-full ${rc.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-500'}`}>
                      {rc.status === 'active' ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex gap-1.5">
                      <button onClick={() => navigate(`/vendor-rate-cards/edit/${rc._id}`)} className="text-primary-600 hover:text-primary-900" title="Edit">
                        <Edit className="h-3.5 w-3.5" />
                      </button>
                      {rc.status === 'active' && (
                        <button onClick={() => handleDeactivate(rc._id)} className="text-yellow-600 hover:text-yellow-800" title="Deactivate">
                          <XCircle className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button onClick={() => setDeleteId(rc._id)} className="text-red-500 hover:text-red-700" title="Delete">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>

        {pages > 1 && (
          <div className="px-6 py-3 border-t border-gray-200 flex items-center justify-between">
            <div className="text-sm text-gray-700">Showing {(page - 1) * 15 + 1}–{Math.min(page * 15, total)} of {total}</div>
            <div className="flex gap-2">
              <button onClick={() => setPage(page - 1)} disabled={page === 1} className="btn-secondary disabled:opacity-50">Previous</button>
              <button onClick={() => setPage(page + 1)} disabled={page === pages} className="btn-secondary disabled:opacity-50">Next</button>
            </div>
          </div>
        )}
      </div>

      {/* Delete Modal */}
      {deleteId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-sm mx-4">
            <h2 className="text-lg font-bold text-gray-900 mb-2">Delete Rate Card</h2>
            <p className="text-gray-500 text-sm mb-6">Are you sure? This action cannot be undone.</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteId(null)} className="btn-secondary flex-1">Cancel</button>
              <button onClick={handleDelete} className="flex-1 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm font-medium">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
