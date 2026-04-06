import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FileText, Eye, XCircle, ChevronLeft, ChevronRight, Filter, CheckSquare } from 'lucide-react'
import { challansApi } from '@/services/api'
import { DeliveryChallan } from '@/types/deliveryChallan'
import { useAuthStore } from '@/stores/authStore'
import GenerateCombinedInvoiceModal from '@/components/modals/GenerateCombinedInvoiceModal'

type PeriodPreset = '15days' | 'monthly' | '45days' | 'custom' | ''

export default function ChallansPage() {
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const isSuperAdmin = user?.role === 'super_admin'

  const [challans, setChallans] = useState<DeliveryChallan[]>([])
  const [loading, setLoading] = useState(true)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const limit = 20

  // Filters
  const [filterStatus, setFilterStatus] = useState('')
  const [filterInvoiceStatus, setFilterInvoiceStatus] = useState('')
  const [filterBranchId, setFilterBranchId] = useState('')
  const [periodPreset, setPeriodPreset] = useState<PeriodPreset>('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')

  // Selection
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [selectionBranchId, setSelectionBranchId] = useState<string | null>(null)
  const [branchWarning, setBranchWarning] = useState('')

  // Modals
  const [cancelId, setCancelId] = useState<string | null>(null)
  const [cancelReason, setCancelReason] = useState('')
  const [cancelling, setCancelling] = useState(false)
  const [showCombinedModal, setShowCombinedModal] = useState(false)
  const [successMsg, setSuccessMsg] = useState('')

  const getDateRange = (preset: PeriodPreset): { start: string; end: string } => {
    const now = new Date()
    const fmt = (d: Date) => d.toISOString().split('T')[0]
    if (preset === '15days') return { start: fmt(new Date(now.getTime() - 15 * 86400000)), end: fmt(now) }
    if (preset === 'monthly') return { start: fmt(new Date(now.getFullYear(), now.getMonth(), 1)), end: fmt(now) }
    if (preset === '45days') return { start: fmt(new Date(now.getTime() - 45 * 86400000)), end: fmt(now) }
    return { start: '', end: '' }
  }

  const fetchChallans = async () => {
    setLoading(true)
    try {
      const params: any = { page, limit }
      if (filterStatus) params.status = filterStatus
      if (filterInvoiceStatus) params.invoiceStatus = filterInvoiceStatus
      if (filterBranchId) params.branchId = filterBranchId

      if (periodPreset && periodPreset !== 'custom') {
        params.periodPreset = periodPreset
      } else {
        if (startDate) params.startDate = startDate
        if (endDate) params.endDate = endDate
      }

      const res = await challansApi.getAll(params)
      setChallans(res.data.data || [])
      setTotal(res.data.total || 0)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchChallans() }, [page, filterStatus, filterInvoiceStatus, filterBranchId, periodPreset, startDate, endDate])

  const handlePeriodPreset = (preset: PeriodPreset) => {
    setPeriodPreset(preset)
    setPage(1)
    if (preset !== 'custom') { setStartDate(''); setEndDate('') }
  }

  const handleReset = () => {
    setFilterStatus(''); setFilterInvoiceStatus(''); setFilterBranchId('')
    setPeriodPreset(''); setStartDate(''); setEndDate(''); setPage(1)
  }

  // ── Selection logic ──────────────────────────────────────────────────────
  const toggleSelect = (challan: DeliveryChallan) => {
    if (challan.invoiceStatus === 'invoiced' || challan.status === 'cancelled') return
    setBranchWarning('')

    if (selected.has(challan._id)) {
      const next = new Set(selected)
      next.delete(challan._id)
      setSelected(next)
      if (next.size === 0) setSelectionBranchId(null)
      return
    }

    const challanBranch = challan.branchId || null
    if (selected.size > 0 && selectionBranchId && challanBranch !== selectionBranchId) {
      setBranchWarning('You can only combine challans from the same branch. Deselect current selection or filter by branch first.')
      return
    }

    const next = new Set(selected)
    next.add(challan._id)
    setSelected(next)
    if (!selectionBranchId) setSelectionBranchId(challanBranch)
  }

  const handleSelectAll = () => {
    const selectable = challans.filter(c => c.invoiceStatus === 'uninvoiced' && c.status === 'generated')
    const branchSet = new Set(selectable.map(c => c.branchId || '').filter(Boolean))
    if (branchSet.size > 1) {
      setBranchWarning('Cannot select all — challans belong to multiple branches. Filter by branch first.')
      return
    }
    setBranchWarning('')
    const allIds = new Set(selectable.map(c => c._id))
    const allSelected = selectable.every(c => selected.has(c._id))
    if (allSelected) {
      setSelected(new Set()); setSelectionBranchId(null)
    } else {
      setSelected(allIds)
      setSelectionBranchId(branchSet.size === 1 ? [...branchSet][0] : null)
    }
  }

  const selectedChallans = challans.filter(c => selected.has(c._id))
  const allSelectableSelected = challans
    .filter(c => c.invoiceStatus === 'uninvoiced' && c.status === 'generated')
    .every(c => selected.has(c._id))

  // ── Cancel ───────────────────────────────────────────────────────────────
  const handleCancel = async () => {
    if (!cancelId) return
    setCancelling(true)
    try {
      await challansApi.cancel(cancelId, cancelReason)
      setCancelId(null); setCancelReason('')
      fetchChallans()
    } catch (err) { console.error(err) }
    finally { setCancelling(false) }
  }

  // ── Combined invoice success ──────────────────────────────────────────────
  const handleCombinedSuccess = (invoice: any) => {
    setShowCombinedModal(false)
    setSelected(new Set()); setSelectionBranchId(null)
    setSuccessMsg(`Combined Invoice ${invoice.invoiceNumber} generated successfully covering ${selectedChallans.length} delivery challans.`)
    setTimeout(() => setSuccessMsg(''), 6000)
    fetchChallans()
  }

  const totalPages = Math.ceil(total / limit)
  const effectiveDates = periodPreset && periodPreset !== 'custom' ? getDateRange(periodPreset) : { start: startDate, end: endDate }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Delivery Challans</h1>
          <p className="text-sm text-gray-500 mt-0.5">{total} challans total</p>
        </div>
      </div>

      {/* Success toast */}
      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 text-sm text-emerald-700 font-medium flex items-center gap-2">
          <CheckSquare className="w-4 h-4 flex-shrink-0" /> {successMsg}
        </div>
      )}

      {/* Filters */}
      <div className="card p-4 space-y-3">
        <div className="flex flex-wrap gap-3 items-end">
          <Filter className="w-4 h-4 text-gray-400 self-center" />

          {/* Period presets */}
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Period</label>
            <div className="flex gap-1.5">
              {(['15days', 'monthly', '45days', 'custom'] as PeriodPreset[]).map(p => (
                <button key={p} onClick={() => handlePeriodPreset(p)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                    periodPreset === p ? 'bg-primary-600 text-white border-primary-600' : 'bg-white text-gray-600 border-gray-200 hover:border-primary-400'
                  }`}>
                  {p === '15days' ? '15 Days' : p === 'monthly' ? 'This Month' : p === '45days' ? '45 Days' : 'Custom'}
                </button>
              ))}
            </div>
          </div>

          {/* Custom date range */}
          {periodPreset === 'custom' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">From</label>
                <input type="date" value={startDate} onChange={e => { setStartDate(e.target.value); setPage(1) }}
                  className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 outline-none" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">To</label>
                <input type="date" value={endDate} onChange={e => { setEndDate(e.target.value); setPage(1) }}
                  className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 outline-none" />
              </div>
            </>
          )}

          {/* Status */}
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Status</label>
            <select value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setPage(1) }}
              className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 outline-none">
              <option value="">All</option>
              <option value="generated">Generated</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          {/* Invoice status */}
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Invoice Status</label>
            <select value={filterInvoiceStatus} onChange={e => { setFilterInvoiceStatus(e.target.value); setPage(1) }}
              className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 outline-none">
              <option value="">All</option>
              <option value="uninvoiced">Uninvoiced</option>
              <option value="invoiced">Invoiced</option>
            </select>
          </div>

          {(filterStatus || filterInvoiceStatus || filterBranchId || periodPreset || startDate || endDate) && (
            <button onClick={handleReset} className="text-xs text-gray-500 hover:text-gray-700 underline self-end pb-2">
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Selection bar */}
      {selected.size > 0 && (
        <div className="card p-4 bg-primary-50 border border-primary-200 flex items-center justify-between gap-4">
          <p className="text-sm font-semibold text-primary-700">
            {selected.size} challan{selected.size > 1 ? 's' : ''} selected
            {selectedChallans[0] && ` from ${selectedChallans[0].deliverTo?.gstTradeName || selectedChallans[0].deliverTo?.branchName}`}
          </p>
          <div className="flex items-center gap-3">
            <button onClick={() => { setSelected(new Set()); setSelectionBranchId(null); setBranchWarning('') }}
              className="text-xs text-primary-600 hover:text-primary-800 underline font-medium">
              Clear selection
            </button>
            {isSuperAdmin && (
              <button onClick={() => setShowCombinedModal(true)}
                className="flex items-center gap-2 btn-primary text-sm">
                <FileText className="w-4 h-4" />
                Generate Combined Invoice ({selected.size} selected)
              </button>
            )}
          </div>
        </div>
      )}

      {/* Branch warning */}
      {branchWarning && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-sm text-amber-700">
          ⚠ {branchWarning}
        </div>
      )}

      {/* Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 border-[3px] border-primary-600 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : challans.length === 0 ? (
          <div className="text-center py-16">
            <FileText className="w-10 h-10 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500 font-medium">No challans found</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100">
                    {isSuperAdmin && (
                      <th className="px-4 py-3 w-10">
                        <input type="checkbox"
                          checked={allSelectableSelected && challans.some(c => c.invoiceStatus === 'uninvoiced' && c.status === 'generated')}
                          onChange={handleSelectAll}
                          className="rounded border-gray-300 text-primary-600 focus:ring-primary-500 cursor-pointer" />
                      </th>
                    )}
                    {['Challan #', 'Order #', 'Deliver To', 'Date', 'Items', 'Type', 'Status', 'Invoice Status', 'Actions'].map((h, i) => (
                      <th key={h} className={`px-4 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-widest ${i >= 7 ? 'text-right' : 'text-left'}`}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {challans.map(c => {
                    const isSelectable = c.invoiceStatus === 'uninvoiced' && c.status === 'generated'
                    const isSelected = selected.has(c._id)
                    return (
                      <tr key={c._id} className={`hover:bg-gray-50/50 transition-colors ${isSelected ? 'bg-primary-50/40' : ''}`}>
                        {isSuperAdmin && (
                          <td className="px-4 py-3.5">
                            <input type="checkbox"
                              checked={isSelected}
                              disabled={!isSelectable}
                              onChange={() => toggleSelect(c)}
                              className="rounded border-gray-300 text-primary-600 focus:ring-primary-500 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed" />
                          </td>
                        )}
                        <td className="px-4 py-3.5">
                          <span className="font-mono font-bold text-sm text-gray-900">{c.challanNumber}</span>
                        </td>
                        <td className="px-4 py-3.5 text-sm text-gray-700">
                          {typeof c.orderId === 'object' ? c.orderId?.orderNumber : '—'}
                        </td>
                        <td className="px-4 py-3.5 text-sm text-gray-700 max-w-[160px] truncate">
                          {c.deliverTo.gstTradeName || c.deliverTo.branchName}
                        </td>
                        <td className="px-4 py-3.5 text-sm text-gray-600">
                          {new Date(c.challanDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </td>
                        <td className="px-4 py-3.5 text-sm text-gray-700">
                          {(c.totalItemsCount || 0).toLocaleString('en-IN')}
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-medium">{c.challanType}</span>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${
                            c.status === 'generated' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-red-50 text-red-600 border-red-200'
                          }`}>
                            {c.status === 'generated' ? 'Generated' : 'Cancelled'}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          {c.invoiceStatus === 'invoiced' ? (
                            <div className="flex flex-col items-end gap-1">
                              <span className="text-xs font-bold px-2.5 py-1 rounded-full border bg-sky-50 text-sky-700 border-sky-200">Invoiced</span>
                              {c.invoiceId && (
                                <button onClick={() => navigate(`/invoices/${typeof c.invoiceId === 'object' ? c.invoiceId._id : c.invoiceId}`)}
                                  className="text-[11px] text-primary-600 hover:underline font-mono">
                                  {typeof c.invoiceId === 'object' ? c.invoiceId.invoiceNumber : 'View'}
                                </button>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs font-bold px-2.5 py-1 rounded-full border bg-amber-50 text-amber-700 border-amber-200">Uninvoiced</span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button onClick={() => navigate(`/challans/${c._id}`)}
                              className="flex items-center gap-1.5 text-xs font-semibold text-primary-600 hover:text-primary-700 bg-primary-50 hover:bg-primary-100 px-3 py-1.5 rounded-lg transition-colors">
                              <Eye className="w-3.5 h-3.5" /> View
                            </button>
                            {isSuperAdmin && c.status === 'generated' && (
                              <button onClick={() => { setCancelId(c._id); setCancelReason('') }}
                                className="flex items-center gap-1.5 text-xs font-semibold text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100 px-3 py-1.5 rounded-lg transition-colors">
                                <XCircle className="w-3.5 h-3.5" /> Cancel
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

            {totalPages > 1 && (
              <div className="px-5 py-3 border-t border-gray-100 flex items-center justify-between">
                <p className="text-xs text-gray-400">Page {page} of {totalPages} · {total} total</p>
                <div className="flex gap-2">
                  <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                    className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-40 transition-colors">
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                    className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-40 transition-colors">
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Cancel modal */}
      {cancelId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6">
            <div className="w-12 h-12 bg-red-50 rounded-2xl flex items-center justify-center mb-4">
              <XCircle className="w-6 h-6 text-red-500" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-1">Cancel Challan</h3>
            <p className="text-sm text-gray-500 mb-4">This action cannot be undone. Provide a reason (optional).</p>
            <textarea value={cancelReason} onChange={e => setCancelReason(e.target.value)} rows={3}
              placeholder="Reason for cancellation…"
              className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-red-400 mb-4 resize-none" />
            <div className="flex gap-3">
              <button onClick={() => setCancelId(null)} className="flex-1 btn-secondary" disabled={cancelling}>Back</button>
              <button onClick={handleCancel} disabled={cancelling}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-medium transition-colors disabled:opacity-50">
                {cancelling ? 'Cancelling…' : 'Confirm Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Combined invoice modal */}
      {showCombinedModal && (
        <GenerateCombinedInvoiceModal
          selectedChallans={selectedChallans}
          filterStartDate={effectiveDates.start}
          filterEndDate={effectiveDates.end}
          onSuccess={handleCombinedSuccess}
          onClose={() => setShowCombinedModal(false)}
        />
      )}
    </div>
  )
}
