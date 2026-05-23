import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Plus, Edit, Trash2, XCircle, Package, Building2, TrendingUp, Clock, CheckCircle } from 'lucide-react'
import { toast } from 'sonner'
import { vendorRateCardsApi, vendorsApi, customersApi } from '@/services/api'

interface RateCard {
  _id: string
  vendorId: { _id: string; companyName: string; vendorCode: string }
  customerId: { _id: string; companyName: string; customerCode: string }
  productId: { _id: string; name: string; sku: string }
  basePrice: number
  unit: string
  gstRate: number
  hsnCode: string
  moq: number
  leadTimeDays: number
  cityPricing: Array<{ city: string; price: number }>
  bulkSlabs: Array<{ minQty: number; maxQty: number | null; price: number }>
  validFrom: string
  validTo: string
  approvalStatus: 'active' | 'inactive' | 'pending_approval' | 'rejected'
  approvalNote?: string
  approvedBy?: { firstName: string; lastName: string }
  createdBy?: { firstName: string; lastName: string }
  isByv?: boolean
}

interface Stats {
  total: number
  active: number
  pending: number
  rejected: number
  expired: number
  vendorsWithRateCards: number
}

const STATUS_BADGE: Record<string, string> = {
  active: 'bg-green-100 text-green-800',
  inactive: 'bg-gray-100 text-gray-600',
  pending_approval: 'bg-yellow-100 text-yellow-800',
  rejected: 'bg-red-100 text-red-700',
}
const STATUS_LABEL: Record<string, string> = {
  active: 'Active',
  inactive: 'Inactive',
  pending_approval: 'Pending Approval',
  rejected: 'Rejected',
}

export default function VendorRateCardsPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const preselectedVendor = searchParams.get('vendorId') || ''

  const [tab, setTab] = useState<'all' | 'approvals'>('all')
  const [rateCards, setRateCards] = useState<RateCard[]>([])
  const [pendingCards, setPendingCards] = useState<RateCard[]>([])
  const [vendors, setVendors] = useState<any[]>([])
  const [customers, setCustomers] = useState<any[]>([])
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)
  const [pendingLoading, setPendingLoading] = useState(false)
  const [pendingPage, setPendingPage] = useState(1)
  const [pendingTotal, setPendingTotal] = useState(0)
  const [pendingPages, setPendingPages] = useState(0)
  const [vendorFilter, setVendorFilter] = useState(preselectedVendor)
  const [customerFilter, setCustomerFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [pages, setPages] = useState(0)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [noteModal, setNoteModal] = useState<{ id: string; action: 'approve' | 'reject' } | null>(null)
  const [note, setNote] = useState('')

  useEffect(() => {
    vendorsApi.getAll({ limit: 200, status: 'active' }).then(res => setVendors(res.data?.data || [])).catch(() => {})
    customersApi.getAll({ limit: 200 }).then(res => setCustomers(res.data?.customers || [])).catch(() => {})
    refreshStats()
  }, [])

  useEffect(() => { fetchRateCards() }, [page, vendorFilter, customerFilter, statusFilter])
  useEffect(() => { if (tab === 'approvals') fetchPending() }, [tab, pendingPage])

  const refreshStats = () => vendorRateCardsApi.getStats().then(res => setStats(res.data?.data || null)).catch(() => {})

  const fetchRateCards = async () => {
    try {
      setLoading(true)
      const params: any = { page, limit: 15 }
      if (vendorFilter) params.vendorId = vendorFilter
      if (customerFilter) params.customerId = customerFilter
      if (statusFilter) {
        params.approvalStatus = statusFilter
      } else {
        // exclude pending_approval from All tab — they live in Rate Card Approvals tab only
        params.excludeStatus = 'pending_approval'
      }
      const res = await vendorRateCardsApi.getAll(params)
      setRateCards(res.data?.data || [])
      setTotal(res.data?.pagination?.total || 0)
      setPages(res.data?.pagination?.pages || 0)
    } catch { toast.error('Failed to load rate cards') }
    finally { setLoading(false) }
  }

  const fetchPending = async () => {
    setPendingLoading(true)
    try {
      const res = await vendorRateCardsApi.getPendingApprovals({ page: pendingPage, limit: 15 })
      setPendingCards(res.data?.data || [])
      setPendingTotal(res.data?.pagination?.total || 0)
      setPendingPages(res.data?.pagination?.pages || 0)
    } catch { toast.error('Failed to load pending approvals') }
    finally { setPendingLoading(false) }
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

  const handleApproveReject = async () => {
    if (!noteModal) return
    try {
      if (noteModal.action === 'approve') {
        await vendorRateCardsApi.approve(noteModal.id, note)
        toast.success('Rate card approved')
      } else {
        await vendorRateCardsApi.reject(noteModal.id, note)
        toast.success('Rate card rejected')
      }
      setNoteModal(null); setNote('')
      fetchPending(); fetchRateCards(); refreshStats()
    } catch (err: any) { toast.error(err.response?.data?.error || 'Failed') }
  }

  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })

  const RateCardRow = ({ rc, showActions = true }: { rc: RateCard; showActions?: boolean }) => (
    <tr className="hover:bg-gray-50">
      <td className="px-3 py-3 text-xs">
        <div className="font-medium text-gray-900 truncate">{rc.vendorId?.companyName}</div>
        <div className="text-gray-400">{rc.vendorId?.vendorCode}</div>
      </td>
      <td className="px-3 py-3 text-xs">
        <div className="font-medium text-gray-900 truncate">{rc.customerId?.companyName}</div>
        <div className="text-gray-400">{rc.customerId?.customerCode}</div>
      </td>
      <td className="px-3 py-3 text-xs">
        <div className="font-medium text-gray-900 truncate">{rc.productId?.name}</div>
        <div className="text-gray-400">{rc.productId?.sku}</div>
      </td>
      <td className="px-3 py-3 text-xs font-medium text-gray-900">
        ₹{rc.basePrice.toLocaleString()}<span className="text-gray-400 font-normal">/{rc.unit}</span>
        {rc.bulkSlabs.length > 0 && <div className="text-gray-400 font-normal">{rc.bulkSlabs.length} slab{rc.bulkSlabs.length > 1 ? 's' : ''}</div>}
      </td>
      <td className="px-3 py-3 text-xs text-gray-600">{rc.gstRate}%</td>
      <td className="px-3 py-3 text-xs text-gray-600">{rc.moq}</td>
      <td className="px-3 py-3 text-xs text-gray-600">{rc.leadTimeDays}d</td>
      <td className="px-3 py-3 text-xs">
        {rc.cityPricing.length > 0 ? (
          <div className="space-y-0.5">
            {rc.cityPricing.slice(0, 2).map((cp, i) => (
              <div key={i} className="text-gray-600">{cp.city}: ₹{cp.price.toLocaleString()}</div>
            ))}
            {rc.cityPricing.length > 2 && <div className="text-gray-400">+{rc.cityPricing.length - 2} more</div>}
          </div>
        ) : <span className="text-gray-400">—</span>}
      </td>
      <td className="px-3 py-3 text-xs">
        <div className="text-gray-700">{formatDate(rc.validFrom)}</div>
        <div className="text-gray-400">→ {formatDate(rc.validTo)}</div>
      </td>
      <td className="px-3 py-3">
        <span className={`inline-flex px-1.5 py-0.5 text-xs font-semibold rounded-full ${STATUS_BADGE[rc.approvalStatus]}`}>
          {STATUS_LABEL[rc.approvalStatus]}
        </span>
        {rc.approvalNote && <div className="text-xs text-gray-400 mt-0.5 truncate" title={rc.approvalNote}>{rc.approvalNote}</div>}
      </td>
      <td className="px-3 py-3 text-sm">
        {showActions ? (
          <div className="flex gap-1.5">
            {rc.approvalStatus === 'pending_approval' && !rc.isByv && (
              <>
                <button onClick={() => { setNoteModal({ id: rc._id, action: 'approve' }); setNote('') }} className="text-green-600 hover:text-green-800" title="Approve"><CheckCircle className="h-3.5 w-3.5" /></button>
                <button onClick={() => { setNoteModal({ id: rc._id, action: 'reject' }); setNote('') }} className="text-red-500 hover:text-red-700" title="Reject"><XCircle className="h-3.5 w-3.5" /></button>
              </>
            )}
            {rc.approvalStatus === 'pending_approval' && rc.isByv && (
              <span className="text-xs text-yellow-600 italic">Awaiting client</span>
            )}
            {rc.approvalStatus !== 'rejected' && (
              <button onClick={() => navigate(`/vendor-rate-cards/edit/${rc._id}`)} className="text-primary-600 hover:text-primary-900" title="Edit"><Edit className="h-3.5 w-3.5" /></button>
            )}
            {rc.approvalStatus === 'active' && (
              <button onClick={() => handleDeactivate(rc._id)} className="text-yellow-600 hover:text-yellow-800" title="Deactivate"><XCircle className="h-3.5 w-3.5" /></button>
            )}
            <button onClick={() => setDeleteId(rc._id)} className="text-red-600 hover:text-red-900" title="Delete"><Trash2 className="h-3.5 w-3.5" /></button>
          </div>
        ) : (
          <span className="text-xs text-gray-400 italic">Read only</span>
        )}
      </td>
    </tr>
  )

  const tableHeaders = ['Vendor', 'Client', 'Product / SKU', 'Price', 'GST', 'MOQ', 'Lead', 'City Prices', 'Validity', 'Status', 'Actions']
  const colWidths = ['w-[12%]', 'w-[12%]', 'w-[13%]', 'w-[10%]', 'w-[5%]', 'w-[5%]', 'w-[5%]', 'w-[12%]', 'w-[10%]', 'w-[10%]', 'w-[6%]']

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Vendor Rate Cards</h1>
          <p className="text-gray-600">Manage item-level pricing per vendor</p>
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
            { label: 'Pending Approval', value: stats.pending, icon: Clock, color: 'text-yellow-600', bg: 'bg-yellow-50' },
            { label: 'Vendors with Cards', value: stats.vendorsWithRateCards, icon: Building2, color: 'text-purple-600', bg: 'bg-purple-50' },
          ].map((s, i) => (
            <div key={i} className="card p-4 flex items-center gap-3">
              <div className={`${s.bg} p-2.5 rounded-lg`}><s.icon className={`h-5 w-5 ${s.color}`} /></div>
              <div><p className="text-xs text-gray-500">{s.label}</p><p className="text-xl font-bold text-gray-900">{s.value}</p></div>
            </div>
          ))}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 border-b border-gray-200">
        {[{ key: 'all', label: 'All Rate Cards' }, { key: 'approvals', label: `Rate Card Approvals${stats?.pending ? ` (${stats.pending})` : ''}` }].map(t => (
          <button key={t.key} onClick={() => setTab(t.key as any)}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${tab === t.key ? 'border-primary-600 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'all' && (
        <>
          {/* Filters */}
          <div className="card p-4 flex flex-wrap gap-4">
            <select value={vendorFilter} onChange={e => { setVendorFilter(e.target.value); setPage(1) }}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 text-sm">
              <option value="">All Vendors</option>
              {vendors.map(v => <option key={v._id} value={v._id}>{v.companyName} ({v.vendorCode})</option>)}
            </select>
            <select value={customerFilter} onChange={e => { setCustomerFilter(e.target.value); setPage(1) }}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 text-sm">
              <option value="">All Clients</option>
              {customers.filter(c => c.customerType === 'main_admin').map(c => <option key={c._id} value={c._id}>{c.companyName} ({c.customerCode})</option>)}
            </select>
            <select value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1) }}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 text-sm">
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          <div className="card overflow-hidden">
            <table className="w-full divide-y divide-gray-200 table-fixed">
              <thead className="bg-gray-50">
                <tr>{tableHeaders.map((h, i) => <th key={h} className={`px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase ${colWidths[i]}`}>{h}</th>)}</tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {loading ? (
                  <tr><td colSpan={11} className="px-6 py-8 text-center"><div className="flex justify-center"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-600" /></div></td></tr>
                ) : rateCards.length === 0 ? (
                  <tr><td colSpan={11} className="px-6 py-8 text-center text-gray-500">No rate cards found</td></tr>
                ) : rateCards.map(rc => <RateCardRow key={rc._id} rc={rc} />)}
              </tbody>
            </table>
            {pages > 1 && (
              <div className="px-6 py-3 border-t border-gray-200 flex items-center justify-between">
                <div className="text-sm text-gray-700">Showing {(page - 1) * 15 + 1} to {Math.min(page * 15, total)} of {total}</div>
                <div className="flex gap-2">
                  <button onClick={() => setPage(page - 1)} disabled={page === 1} className="btn-secondary disabled:opacity-50">Previous</button>
                  <button onClick={() => setPage(page + 1)} disabled={page === pages} className="btn-secondary disabled:opacity-50">Next</button>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {tab === 'approvals' && (
        <div className="card overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-200">
            <p className="text-sm text-gray-600">Rate cards submitted by vendors awaiting your approval. Approve to activate or reject with a note.</p>
          </div>
          <table className="w-full divide-y divide-gray-200 table-fixed">
            <thead className="bg-gray-50">
              <tr>{tableHeaders.map((h, i) => <th key={h} className={`px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase ${colWidths[i]}`}>{h}</th>)}</tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {pendingLoading ? (
                <tr><td colSpan={11} className="px-6 py-8 text-center"><div className="flex justify-center"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-600" /></div></td></tr>
              ) : pendingCards.length === 0 ? (
                <tr><td colSpan={11} className="px-6 py-8 text-center text-gray-500">No pending approvals</td></tr>
              ) : pendingCards.map(rc => <RateCardRow key={rc._id} rc={rc} />)}
            </tbody>
          </table>
          {pendingPages > 1 && (
            <div className="px-6 py-3 border-t border-gray-200 flex items-center justify-between">
              <div className="text-sm text-gray-700">Showing {(pendingPage - 1) * 15 + 1} to {Math.min(pendingPage * 15, pendingTotal)} of {pendingTotal}</div>
              <div className="flex gap-2">
                <button onClick={() => setPendingPage(pendingPage - 1)} disabled={pendingPage === 1} className="btn-secondary disabled:opacity-50">Previous</button>
                <button onClick={() => setPendingPage(pendingPage + 1)} disabled={pendingPage === pendingPages} className="btn-secondary disabled:opacity-50">Next</button>
              </div>
            </div>
          )}
        </div>
      )}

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

      {/* Approve / Reject Note Modal */}
      {noteModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-xl font-bold mb-2 text-gray-900">{noteModal.action === 'approve' ? 'Approve' : 'Reject'} Rate Card</h2>
            <p className="text-gray-500 text-sm mb-4">{noteModal.action === 'reject' ? 'Please provide a reason for rejection.' : 'Optionally add a note.'}</p>
            <textarea value={note} onChange={e => setNote(e.target.value)} rows={3} placeholder={noteModal.action === 'reject' ? 'Rejection reason...' : 'Note (optional)...'}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 mb-4" />
            <div className="flex gap-4">
              <button onClick={() => { setNoteModal(null); setNote('') }} className="btn-secondary flex-1">Cancel</button>
              <button onClick={handleApproveReject}
                className={`flex-1 text-white px-4 py-2 rounded-lg ${noteModal.action === 'approve' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}`}>
                {noteModal.action === 'approve' ? 'Approve' : 'Reject'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
