import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Plus, Edit, Trash2, XCircle, IndianRupee, Package, Building2, TrendingUp } from 'lucide-react'
import { useNotification } from '@/hooks/useNotification'
import { clientRateCardsApi, customersApi } from '@/services/api'

interface RateCard {
  _id: string
  customerId: { _id: string; companyName: string; customerCode: string }
  productId: { _id: string; name: string; sku: string }
  basePrice: number
  unit: string
  gstRate: number
  hsnCode: string
  moq: number
  leadTimeDays: number
  branchPricing: Array<{ branchId: { _id: string; branchName: string; branchCode: string }; price: number }>
  bulkSlabs: Array<{ minQty: number; maxQty: number | null; price: number }>
  validFrom: string
  validTo: string
  isActive: boolean
}

interface Stats {
  total: number
  active: number
  expired: number
  clientsWithRateCards: number
}

export default function ClientRateCardsPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const preselectedCustomer = searchParams.get('customerId') || ''

  const { notify, NotificationBanner } = useNotification()
  const [rateCards, setRateCards] = useState<RateCard[]>([])
  const [customers, setCustomers] = useState<any[]>([])
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)
  const [customerFilter, setCustomerFilter] = useState(preselectedCustomer)
  const [activeFilter, setActiveFilter] = useState('true')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [pages, setPages] = useState(0)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  useEffect(() => {
    customersApi.getAll({ limit: 200 }).then(res => {
      const all = res.data?.customers || res.data?.data || []
      // Only show main_admin customers (not branches)
      setCustomers(all.filter((c: any) => c.customerType !== 'branch'))
    }).catch(() => {})
    clientRateCardsApi.getStats().then(res => {
      setStats(res.data?.data || null)
    }).catch(() => {})
  }, [])

  useEffect(() => {
    fetchRateCards()
  }, [page, customerFilter, activeFilter])

  const fetchRateCards = async () => {
    try {
      setLoading(true)
      const params: any = { page, limit: 15 }
      if (customerFilter) params.customerId = customerFilter
      if (activeFilter) params.isActive = activeFilter
      const res = await clientRateCardsApi.getAll(params)
      setRateCards(res.data?.data || [])
      setTotal(res.data?.pagination?.total || 0)
      setPages(res.data?.pagination?.pages || 0)
    } catch {
      notify.error('Failed to load rate cards')
    } finally {
      setLoading(false)
    }
  }

  const handleDeactivate = async (id: string) => {
    try {
      await clientRateCardsApi.deactivate(id)
      notify.success('Rate card deactivated')
      fetchRateCards()
      clientRateCardsApi.getStats().then(res => setStats(res.data?.data || null))
    } catch (err: any) {
      notify.error(err.response?.data?.error || 'Failed to deactivate')
    }
  }

  const handleDelete = async () => {
    if (!deleteId) return
    try {
      await clientRateCardsApi.remove(deleteId)
      notify.success('Rate card deleted')
      setDeleteId(null)
      fetchRateCards()
      clientRateCardsApi.getStats().then(res => setStats(res.data?.data || null))
    } catch (err: any) {
      notify.error(err.response?.data?.error || 'Failed to delete')
    }
  }

  const isExpired = (validTo: string) => new Date(validTo) < new Date()

  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })

  return (
    <div className="space-y-6">
      {NotificationBanner}
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Client Rate Cards</h1>
          <p className="text-gray-600">Manage item-level pricing per client</p>
        </div>
        <button onClick={() => navigate('/client-rate-cards/create')} className="btn-primary flex items-center gap-2">
          <Plus className="h-4 w-4" />
          Add Rate Card
        </button>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Total Rate Cards', value: stats.total, icon: Package, color: 'text-primary-600', bg: 'bg-primary-50' },
            { label: 'Active', value: stats.active, icon: TrendingUp, color: 'text-green-600', bg: 'bg-green-50' },
            { label: 'Expired / Inactive', value: stats.expired, icon: XCircle, color: 'text-red-600', bg: 'bg-red-50' },
            { label: 'Clients with Cards', value: stats.clientsWithRateCards, icon: Building2, color: 'text-purple-600', bg: 'bg-purple-50' },
          ].map((s, i) => (
            <div key={i} className="card p-4 flex items-center gap-3">
              <div className={`${s.bg} p-2.5 rounded-lg`}>
                <s.icon className={`h-5 w-5 ${s.color}`} />
              </div>
              <div>
                <p className="text-xs text-gray-500">{s.label}</p>
                <p className="text-xl font-bold text-gray-900">{s.value}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Filters */}
      <div className="card p-4 flex flex-wrap gap-4">
        <select
          value={customerFilter}
          onChange={e => { setCustomerFilter(e.target.value); setPage(1) }}
          className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
        >
          <option value="">All Clients</option>
          {customers.map(c => (
            <option key={c._id} value={c._id}>{c.companyName} ({c.customerCode})</option>
          ))}
        </select>
        <select
          value={activeFilter}
          onChange={e => { setActiveFilter(e.target.value); setPage(1) }}
          className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
        >
          <option value="">All Status</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
      </div>

      {/* Table */}
      <div className="card">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                {['Client', 'Product / SKU', 'Base Price', 'GST', 'MOQ', 'Lead Time', 'Branch Prices', 'Bulk Slabs', 'Validity', 'Status', 'Actions'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loading ? (
                <tr><td colSpan={11} className="px-6 py-8 text-center">
                  <div className="flex justify-center"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-600" /></div>
                </td></tr>
              ) : rateCards.length === 0 ? (
                <tr><td colSpan={11} className="px-6 py-8 text-center text-gray-500">No rate cards found</td></tr>
              ) : rateCards.map(rc => (
                <tr key={rc._id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-sm">
                    <div className="font-medium text-gray-900">{rc.customerId?.companyName}</div>
                    <div className="text-xs text-gray-500">{rc.customerId?.customerCode}</div>
                  </td>
                  <td className="px-4 py-3 text-sm">
                    <div className="font-medium text-gray-900">{rc.productId?.name}</div>
                    <div className="text-xs text-gray-500">{rc.productId?.sku}</div>
                  </td>
                  <td className="px-4 py-3 text-sm font-medium text-gray-900">
                    ₹{rc.basePrice.toLocaleString()}/{rc.unit}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-700">{rc.gstRate}%</td>
                  <td className="px-4 py-3 text-sm text-gray-700">{rc.moq}</td>
                  <td className="px-4 py-3 text-sm text-gray-700">{rc.leadTimeDays}d</td>
                  <td className="px-4 py-3 text-sm text-gray-700">
                    {rc.branchPricing.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {rc.branchPricing.slice(0, 2).map((bp, i) => (
                          <span key={i} className="inline-flex px-1.5 py-0.5 text-xs bg-blue-50 text-blue-700 rounded">
                            {bp.branchId?.branchName || bp.branchId?.branchCode}: ₹{bp.price}
                          </span>
                        ))}
                        {rc.branchPricing.length > 2 && (
                          <span className="text-xs text-gray-400">+{rc.branchPricing.length - 2}</span>
                        )}
                      </div>
                    ) : <span className="text-gray-400">—</span>}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-700">
                    {rc.bulkSlabs.length > 0 ? (
                      <span className="inline-flex px-1.5 py-0.5 text-xs bg-purple-50 text-purple-700 rounded">
                        {rc.bulkSlabs.length} slab{rc.bulkSlabs.length > 1 ? 's' : ''}
                      </span>
                    ) : <span className="text-gray-400">—</span>}
                  </td>
                  <td className="px-4 py-3 text-sm">
                    <div className="text-xs text-gray-700">{formatDate(rc.validFrom)}</div>
                    <div className="text-xs text-gray-500">to {formatDate(rc.validTo)}</div>
                  </td>
                  <td className="px-4 py-3">
                    {!rc.isActive ? (
                      <span className="inline-flex px-2 py-0.5 text-xs font-semibold rounded-full bg-gray-100 text-gray-600">Inactive</span>
                    ) : isExpired(rc.validTo) ? (
                      <span className="inline-flex px-2 py-0.5 text-xs font-semibold rounded-full bg-red-100 text-red-700">Expired</span>
                    ) : (
                      <span className="inline-flex px-2 py-0.5 text-xs font-semibold rounded-full bg-green-100 text-green-800">Active</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-sm">
                    <div className="flex gap-2">
                      <button onClick={() => navigate(`/client-rate-cards/edit/${rc._id}`)} className="text-primary-600 hover:text-primary-900" title="Edit">
                        <Edit className="h-4 w-4" />
                      </button>
                      {rc.isActive && (
                        <button onClick={() => handleDeactivate(rc._id)} className="text-yellow-600 hover:text-yellow-800" title="Deactivate">
                          <XCircle className="h-4 w-4" />
                        </button>
                      )}
                      <button onClick={() => setDeleteId(rc._id)} className="text-red-600 hover:text-red-900" title="Delete">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pages > 1 && (
          <div className="px-6 py-3 border-t border-gray-200 flex items-center justify-between">
            <div className="text-sm text-gray-700">
              Showing {((page - 1) * 15) + 1} to {Math.min(page * 15, total)} of {total}
            </div>
            <div className="flex gap-2">
              <button onClick={() => setPage(page - 1)} disabled={page === 1} className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed">Previous</button>
              <button onClick={() => setPage(page + 1)} disabled={page === pages} className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed">Next</button>
            </div>
          </div>
        )}
      </div>

      {/* Delete Modal */}
      {deleteId && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-xl font-bold mb-4 text-gray-900">Delete Rate Card</h2>
            <p className="text-gray-600 mb-6">Are you sure? This action cannot be undone.</p>
            <div className="flex gap-4">
              <button onClick={() => setDeleteId(null)} className="btn-secondary flex-1">Cancel</button>
              <button onClick={handleDelete} className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg flex-1">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
