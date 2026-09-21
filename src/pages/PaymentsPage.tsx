import { useEffect, useState, useCallback } from 'react'
import { api } from '@/services/api'
import { formatCurrency, formatDate } from '@/lib/utils'
import {
  CreditCard, IndianRupee, CheckCircle2, Clock, AlertCircle,
  Wallet, ArrowDownToLine, ArrowUpFromLine, Shield, Lock,
  Layers, ExternalLink, Send, Receipt, Truck
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import ConfirmModal from '@/components/modals/ConfirmModal'
import ProofOfPaymentModal from '@/components/modals/ProofOfPaymentModal'

function fmt(d: string) {
  return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

const CLIENT_STATUS: Record<string, { label: string; badge: string; bar: string; icon: any }> = {
  pending:  { label: 'Pending',  badge: 'bg-amber-50 text-amber-700 border-amber-200',       bar: 'bg-amber-400',   icon: Clock },
  invoiced: { label: 'Invoiced', badge: 'bg-sky-50 text-sky-700 border-sky-200',             bar: 'bg-sky-500',     icon: Send },
  paid:     { label: 'Paid',     badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', bar: 'bg-emerald-500', icon: CheckCircle2 },
  overdue:  { label: 'Overdue',  badge: 'bg-red-50 text-red-700 border-red-200',             bar: 'bg-red-500',     icon: AlertCircle },
}

const VENDOR_STATUS: Record<string, { label: string; cls: string }> = {
  pending:            { label: 'Pending',   cls: 'bg-gray-100 text-gray-700' },
  delivery_confirmed: { label: 'Delivered', cls: 'bg-blue-100 text-blue-800' },
  settled:            { label: 'Settled',   cls: 'bg-green-100 text-green-800' },
  on_hold:            { label: 'On Hold',   cls: 'bg-amber-100 text-amber-800' },
}

type Tab = 'receivables' | 'payables'

export default function PaymentsPage() {
  const [tab, setTab]       = useState<Tab>('receivables')
  const [escrow, setEscrow] = useState<any>(null)
  const [platformBalance, setPlatformBalance] = useState<number | null>(null)
  const navigate = useNavigate()

  const refreshKpis = () => {
    api.get('/payments/escrow').then(r => setEscrow(r.data.data)).catch(() => {})
    api.get('/wallet/admin/platform').then(r => setPlatformBalance(r.data.data?.wallet?.balance ?? null)).catch(() => {})
  }

  useEffect(() => { refreshKpis() }, [])

  const escrowKpis = escrow ? [
    { icon: Wallet,          label: 'Escrow Balance',  value: platformBalance ?? escrow.escrowBalance,                              color: 'bg-blue-50 text-blue-600',   sub: 'Platform wallet',       onClick: () => navigate('/wallet') },
    { icon: ArrowDownToLine, label: 'Client Pending',  value: escrow.clientPendingTotal,                         color: 'bg-amber-50 text-amber-600', sub: 'Closed cycles — payment due', openCycles: escrow.clientOpenCyclesTotal, openCount: escrow.clientOpenCyclesCount, totalExposure: escrow.clientTotalExposure },
    { icon: ArrowUpFromLine, label: 'Vendor Pending',  value: escrow.vendorPendingTotal,                         color: 'bg-violet-50 text-violet-600', sub: 'Payables outstanding' },
    { icon: IndianRupee,     label: 'Margin Earned',   value: escrow.marginEarned + escrow.platformFeesEarned,   color: 'bg-green-50 text-green-600', sub: 'Net platform revenue' },
  ] : []

  return (
    <div className="space-y-6">

      {/* Header */}
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-bold text-gray-900">Payments</h1>
          <span className="flex items-center gap-1 px-2 py-0.5 bg-emerald-50 border border-emerald-200 rounded-full text-xs font-semibold text-emerald-700">
            <Lock className="w-3 h-3" /> Secured
          </span>
        </div>
        <p className="text-sm text-gray-500 mt-0.5">Client receivables are per consolidated invoice cycle. Vendor payables are per order.</p>
      </div>

      {/* Trust bar */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-500">
        <span className="flex items-center gap-1.5"><Shield className="w-3.5 h-3.5 text-emerald-500" />Escrow-protected model</span>
        <span className="flex items-center gap-1.5"><Lock className="w-3.5 h-3.5 text-blue-500" />Atomic wallet transactions</span>
        <span className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-indigo-500" />Consolidated billing cycles</span>
      </div>

      {/* Escrow KPI cards */}
      {escrow && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {escrowKpis.map(k => (
            <div key={k.label} onClick={k.onClick} className={`card p-4 flex flex-col justify-between min-h-[100px] ${k.onClick ? 'cursor-pointer hover:shadow-md transition-shadow' : ''}`}>
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-gray-500">{k.label}</p>
                <div className={`p-2 rounded-lg ${k.color}`}><k.icon className="w-4 h-4" /></div>
              </div>
              {'openCycles' in k ? (
                <div className="mt-2 space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[10px] text-gray-500 font-medium">Closed cycles</p>
                      <p className="text-[9px] text-gray-400 leading-tight">Due passed · Payment generated</p>
                    </div>
                    <span className="text-xs font-semibold text-gray-900 shrink-0">{formatCurrency(k.value)}</span>
                  </div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[10px] text-gray-500 font-medium">Open cycles <span className="text-gray-300">({k.openCount})</span></p>
                      <p className="text-[9px] text-gray-400 leading-tight">No payment generated yet</p>
                    </div>
                    <span className="text-xs font-medium text-amber-600 shrink-0">{formatCurrency(k.openCycles)}</span>
                  </div>
                  <div className="border-t border-gray-100 pt-1 flex items-center justify-between">
                    <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wide">Total exposure</span>
                    <span className="text-sm font-bold text-gray-900">{formatCurrency(k.totalExposure)}</span>
                  </div>
                </div>
              ) : (
                <div>
                  <p className="text-xl font-bold text-gray-900">{formatCurrency(k.value || 0)}</p>
                  <p className="text-[11px] text-gray-400 mt-0.5">{k.sub}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex gap-6">
          {(['receivables', 'payables'] as Tab[]).map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`pb-3 text-sm font-medium border-b-2 transition-colors ${tab === t ? 'border-primary-600 text-primary-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
            >
              {t === 'receivables' ? 'Client Receivables' : 'Vendor Payables'}
            </button>
          ))}
        </nav>
      </div>

      {tab === 'receivables' && <ClientReceivablesTab navigate={navigate} onAction={refreshKpis} />}
      {tab === 'payables'    && <VendorPayablesTab onAction={refreshKpis} />}
    </div>
  )
}

// ─── Client Receivables ───────────────────────────────────────────────────────

function ClientReceivablesTab({ navigate, onAction }: { navigate: any; onAction?: () => void }) {
  const [payments, setPayments]         = useState<any[]>([])
  const [loading, setLoading]           = useState(true)
  const [filterStatus, setFilterStatus] = useState('')
  const [page, setPage]   = useState(1)
  const [total, setTotal] = useState(0)
  const [pages, setPages] = useState(0)
  const [proofModal, setProofModal] = useState<{ id: string; amount: number; invoiceNumber?: string } | null>(null)
  const [marking, setMarking] = useState(false)
  const LIMIT = 10

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const params: any = { limit: LIMIT, page }
      if (filterStatus) params.status = filterStatus
      const r = await api.get('/payments/client', { params })
      setPayments(r.data.data || [])
      setTotal(r.data.pagination?.total || 0)
      setPages(r.data.pagination?.pages || 0)
    } catch {}
    setLoading(false)
  }, [filterStatus, page])

  useEffect(() => { setPage(1) }, [filterStatus])
  useEffect(() => { fetchData() }, [fetchData])

  const handleMarkPaid = async () => {
    if (!proofModal) return
    setMarking(true)
    try { await api.post(`/payments/client/${proofModal.id}/pay`); fetchData(); setProofModal(null); onAction?.() }
    catch (e: any) { alert(e.response?.data?.error || 'Failed') }
    setMarking(false)
  }

  return (
    <div className="card overflow-hidden">

      {/* Toolbar */}
      <div className="px-5 py-3 border-b border-gray-100 flex items-center gap-3 bg-gray-50">
        <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Status</span>
        {[['', 'All'], ['invoiced', 'Invoiced'], ['pending', 'Pending'], ['overdue', 'Overdue'], ['paid', 'Paid']].map(([val, label]) => (
          <button
            key={val}
            onClick={() => setFilterStatus(val)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              filterStatus === val ? 'bg-primary-600 text-white shadow-sm' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-100'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" /></div>
      ) : payments.length === 0 ? (
        <div className="flex flex-col items-center py-16 text-center px-6">
          <CreditCard className="w-12 h-12 text-gray-300 mb-3" />
          <p className="text-gray-500">No client payment records found</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-100">
            <thead className="bg-gray-50">
              <tr>
                {[
                  ['Payment #',           'pl-5 pr-3 text-left'],
                  ['Client / Branch',     'px-3 text-left'],
                  ['Consolidated Invoice','px-3 text-left'],
                  ['Terms / Orders',      'px-3 text-left'],
                  ['Breakdown',          'px-3 text-right'],
                  ['Total Due',          'px-3 text-right'],
                  ['Due Date',           'px-3 text-left'],
                  ['Status',             'px-3 text-left'],
                  ['',                   'px-3 text-right'],
                ].map(([h, cls]) => (
                  <th key={h} className={`${cls} py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 bg-white">
              {payments.map(p => {
                const inv        = p.consolidatedInvoiceId
                const cfg        = CLIENT_STATUS[p.status] ?? CLIENT_STATUS['pending']
                const StatusIcon = cfg.icon
                const isOverdue  = p.status === 'overdue'
                const isPaid     = p.status === 'paid'
                const orderCount = p.orderIds?.length || inv?.orderIds?.length || 0
                const daysDiff   = p.dueDate ? Math.floor((Date.now() - new Date(p.dueDate).getTime()) / 86400000) : 0

                return (
                  <tr key={p._id} className="hover:bg-gray-50 transition-colors">

                    {/* Payment # */}
                    <td className="pl-5 pr-3 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <div className={`w-[3px] h-8 rounded-full flex-shrink-0 ${cfg.bar}`} />
                        <div>
                          <p className="text-xs font-bold text-gray-900">{p.paymentNumber || '—'}</p>
                          <p className="text-[10px] text-gray-400 uppercase tracking-wide">Client Pmt</p>
                        </div>
                      </div>
                    </td>

                    {/* Client / Branch */}
                    <td className="px-3 py-3">
                      <p className="text-xs font-semibold text-gray-900 whitespace-nowrap">{p.customerId?.companyName || '—'}</p>
                      <p className="text-[10px] text-gray-400 whitespace-nowrap">{p.branchId?.companyName || p.branchId?.branchName || 'HQ'}</p>
                    </td>

                    {/* Consolidated Invoice */}
                    <td className="px-3 py-3 whitespace-nowrap">
                      {inv?._id ? (
                        <button
                          onClick={() => navigate(`/invoices/${inv._id}`)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 transition-colors"
                        >
                          <Layers className="w-3 h-3" />{inv.invoiceNumber}<ExternalLink className="w-2.5 h-2.5" />
                        </button>
                      ) : <span className="text-[10px] text-gray-300">—</span>}
                      {inv?.invoiceDate && <p className="text-[10px] text-gray-400 mt-0.5">{fmt(inv.invoiceDate)}</p>}
                    </td>

                    {/* Terms / Orders — stacked */}
                    <td className="px-3 py-3 whitespace-nowrap">
                      {inv?.paymentTerms
                        ? <span className="inline-flex text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-violet-50 text-violet-700 border border-violet-200">{inv.paymentTerms}</span>
                        : <span className="text-[10px] text-gray-300">—</span>}
                      <p className="text-[10px] text-gray-500 mt-0.5">{orderCount} order{orderCount !== 1 ? 's' : ''}</p>
                      {inv?.forceClosedDueToSettingChange && (
                        <span className="inline-block mt-1 text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-orange-100 text-orange-700">
                          ⚡ Force Closed
                        </span>
                      )}
                    </td>

                    {/* Breakdown — all 4 figures stacked */}
                    <td className="px-3 py-3 whitespace-nowrap text-right">
                      <p className="text-[10px] text-gray-400">Vendor <span className="text-gray-600 font-medium">{formatCurrency(p.vendorPrice)}</span></p>
                      <p className="text-[10px] text-gray-400">Margin <span className="text-emerald-600 font-semibold">{formatCurrency(p.marginApplied)}{p.vendorPrice > 0 ? ` (${Math.round(p.marginApplied / (p.vendorPrice + p.marginApplied) * 100)}%)` : ''}</span></p>
                      <p className="text-[10px] text-gray-400">Taxable <span className="text-gray-700 font-medium">{formatCurrency(p.tradeNxtPrice)}</span></p>
                      <p className="text-[10px] text-gray-400">GST <span className="text-gray-600">{formatCurrency(p.gstAmount)}</span></p>
                    </td>

                    {/* Total Due */}
                    <td className="px-3 py-3 whitespace-nowrap text-right">
                      <p className="text-sm font-bold text-gray-900">{formatCurrency(p.totalDue)}</p>
                      <p className="text-[10px] text-gray-400">incl. GST</p>
                    </td>

                    {/* Due Date */}
                    <td className="px-3 py-3 whitespace-nowrap">
                      {p.dueDate ? (
                        <>
                          <p className={`text-xs ${isOverdue ? 'text-red-600 font-semibold' : 'text-gray-900'}`}>{fmt(p.dueDate)}</p>
                          {isOverdue && daysDiff > 0
                            ? <span className="inline-block mt-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-red-100 text-red-600">{daysDiff}d overdue</span>
                            : !isPaid && daysDiff < 0
                              ? <span className={`inline-block mt-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded-full ${Math.abs(daysDiff) <= 7 ? 'bg-amber-100 text-amber-600' : 'bg-green-50 text-green-600'}`}>in {Math.abs(daysDiff)}d</span>
                              : isPaid && p.paidAt
                                ? <p className="text-[10px] text-emerald-600 mt-0.5">Paid {fmt(p.paidAt)}</p>
                                : null}
                        </>
                      ) : <span className="text-[10px] text-gray-300">—</span>}
                    </td>

                    {/* Status */}
                    <td className="px-3 py-3 whitespace-nowrap">
                      <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border ${cfg.badge}`}>
                        <StatusIcon className="w-2.5 h-2.5" />{cfg.label}
                      </span>
                      {isPaid && p.paymentReference && (
                        <p className="text-[10px] text-gray-400 mt-0.5 font-mono truncate max-w-[90px]">{p.paymentReference}</p>
                      )}
                    </td>

                    {/* Action */}
                    <td className="px-3 py-3 whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => navigate(`/payments/${p._id}`)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors whitespace-nowrap"
                        >
                          <Receipt className="w-3 h-3" /> Receipt
                        </button>
                        {!isPaid && (
                          <button
                            onClick={() => setProofModal({ id: p._id, amount: p.totalDue, invoiceNumber: p.consolidatedInvoiceId?.invoiceNumber })}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold bg-green-600 text-black rounded-lg hover:bg-green-700 transition-colors whitespace-nowrap"
                          >
                            <CheckCircle2 className="w-3 h-3" /> Mark Paid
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
      )}

      {!loading && payments.length > 0 && (
        <div className="px-6 py-3 bg-gray-50 border-t border-gray-100 flex items-center justify-between">
          <p className="text-xs text-gray-400">
            Showing <span className="font-semibold text-gray-600">{((page - 1) * LIMIT) + 1}–{Math.min(page * LIMIT, total)}</span> of <span className="font-semibold text-gray-600">{total}</span> payment{total !== 1 ? 's' : ''}
          </p>
          <div className="flex items-center gap-3">
            <p className="text-xs text-gray-500">
              Total outstanding: <span className="font-bold text-gray-900">{formatCurrency(payments.filter(p => p.status !== 'paid').reduce((s: number, p: any) => s + p.totalDue, 0))}</span>
              <span className="mx-2 text-gray-300">·</span>
              Total margin: <span className="font-bold text-emerald-600">{formatCurrency(payments.reduce((s: number, p: any) => s + (p.marginApplied || 0), 0))}</span>
            </p>
            {pages > 1 && (
              <div className="flex gap-1">
                <button onClick={() => setPage(page - 1)} disabled={page === 1} className="px-3 py-1.5 text-xs font-medium border border-gray-200 rounded-lg bg-white hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors">Previous</button>
                {Array.from({ length: pages }, (_, i) => i + 1).filter(p => p === 1 || p === pages || Math.abs(p - page) <= 1).reduce((acc: (number|string)[], p, i, arr) => {
                  if (i > 0 && (p as number) - (arr[i-1] as number) > 1) acc.push('…');
                  acc.push(p); return acc;
                }, []).map((p, i) => p === '…'
                  ? <span key={`e${i}`} className="px-2 py-1.5 text-xs text-gray-400">…</span>
                  : <button key={p} onClick={() => setPage(p as number)} className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${page === p ? 'bg-primary-600 text-white' : 'border border-gray-200 bg-white hover:bg-gray-50 text-gray-600'}`}>{p}</button>
                )}
                <button onClick={() => setPage(page + 1)} disabled={page === pages} className="px-3 py-1.5 text-xs font-medium border border-gray-200 rounded-lg bg-white hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors">Next</button>
              </div>
            )}
          </div>
        </div>
      )}
      {proofModal && (
        <ProofOfPaymentModal
          paymentId={proofModal.id}
          invoiceNumber={proofModal.invoiceNumber || ''}
          amount={proofModal.amount}
          onClose={() => setProofModal(null)}
          onSuccess={() => { setProofModal(null); fetchData(); onAction?.() }}
        />
      )}
    </div>
  )
}

// ─── Vendor Payables (logic unchanged) ───────────────────────────────────────

function VendorPayablesTab({ onAction }: { onAction?: () => void }) {
  const [payments, setPayments]         = useState<any[]>([])
  const [loading, setLoading]           = useState(true)
  const [filterStatus, setFilterStatus] = useState('')
  const [page, setPage]   = useState(1)
  const [total, setTotal] = useState(0)
  const [pages, setPages] = useState(0)
  const [confirmSettle, setConfirmSettle]     = useState<{ id: string; amount: number; vendor?: string } | null>(null)
  const [confirmDelivery, setConfirmDelivery] = useState<{ id: string; vendor?: string } | null>(null)
  const [actioning, setActioning] = useState(false)
  const LIMIT = 10

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const params: any = { limit: LIMIT, page }
      if (filterStatus) params.status = filterStatus
      const r = await api.get('/payments/vendor', { params })
      setPayments(r.data.data || [])
      setTotal(r.data.pagination?.total || 0)
      setPages(r.data.pagination?.pages || 0)
    } catch {}
    setLoading(false)
  }, [filterStatus, page])

  useEffect(() => { setPage(1) }, [filterStatus])
  useEffect(() => { fetchData() }, [fetchData])

  const handleSettle = async () => {
    if (!confirmSettle) return
    setActioning(true)
    try { await api.post(`/payments/vendor/${confirmSettle.id}/settle`); fetchData(); setConfirmSettle(null); onAction?.() }
    catch (e: any) { alert(e.response?.data?.error || 'Failed') }
    setActioning(false)
  }

  const handleConfirmDelivery = async () => {
    if (!confirmDelivery) return
    setActioning(true)
    try { await api.post(`/payments/vendor/${confirmDelivery.id}/confirm-delivery`); fetchData(); setConfirmDelivery(null); onAction?.() }
    catch (e: any) { alert(e.response?.data?.error || 'Failed') }
    setActioning(false)
  }

  return (
    <div className="card overflow-hidden">

      {/* Toolbar */}
      <div className="px-5 py-3 border-b border-gray-100 flex items-center gap-3 bg-gray-50">
        <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Status</span>
        {[['', 'All'], ['pending', 'Pending'], ['delivery_confirmed', 'Delivered'], ['settled', 'Settled']].map(([val, label]) => (
          <button
            key={val}
            onClick={() => setFilterStatus(val)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              filterStatus === val ? 'bg-primary-600 text-white shadow-sm' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-100'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" /></div>
      ) : payments.length === 0 ? (
        <div className="flex flex-col items-center py-16 text-center px-6">
          <CreditCard className="w-12 h-12 text-gray-300 mb-3" />
          <p className="text-gray-500">No vendor payment records found</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-100">
            <thead className="bg-gray-50">
              <tr>
                {[
                  ['Settlement ID', 'pl-5 pr-3 text-left'],
                  ['Vendor',        'px-3 text-left'],
                  ['Order',         'px-3 text-left'],
                  ['Vendor Price',  'px-3 text-right'],
                  ['Platform Fee',  'px-3 text-right'],
                  ['Net Payable',   'px-3 text-right'],
                  ['Status',        'px-3 text-left'],
                  ['Settlement Date','px-3 text-left'],
                  ['',              'px-3 text-right'],
                ].map(([h, cls]) => (
                  <th key={h} className={`${cls} py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 bg-white">
              {payments.map(p => {
                const vs = VENDOR_STATUS[p.status] ?? VENDOR_STATUS['pending']
                return (
                  <tr key={p._id} className="hover:bg-gray-50 transition-colors">
                    <td className="pl-5 pr-3 py-3 whitespace-nowrap">
                      <p className="text-xs font-bold text-primary-600">{p.settlementNumber || '—'}</p>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <p className="text-xs font-semibold text-gray-900">{p.vendorId?.companyName || '—'}</p>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <p className="text-xs text-gray-600">{p.orderId?.orderNumber || '—'}</p>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap text-right">
                      <p className="text-xs text-gray-700">{formatCurrency(p.vendorPrice)}</p>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap text-right">
                      <p className="text-xs text-amber-600">{formatCurrency(p.platformFeeAmount)}</p>
                      <p className="text-[10px] text-gray-400">{p.platformFeePercent}%</p>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap text-right">
                      <p className="text-xs font-bold text-gray-900">{formatCurrency(p.netPayable)}</p>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${vs.cls}`}>{vs.label}</span>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <p className="text-xs text-gray-600">{p.settlementDate ? fmt(p.settlementDate) : '—'}</p>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap text-right space-x-2">
                      {p.status === 'pending' && (
                        <button onClick={() => setConfirmDelivery({ id: p._id, vendor: p.vendorId?.companyName })} className="px-2.5 py-1.5 text-[11px] font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
                          Confirm Delivery
                        </button>
                      )}
                      {p.status === 'delivery_confirmed' && (
                        <button onClick={() => setConfirmSettle({ id: p._id, amount: p.netPayable, vendor: p.vendorId?.companyName })} className="px-2.5 py-1.5 text-[11px] font-semibold bg-green-600 text-black rounded-lg hover:bg-green-700 transition-colors">
                          Settle
                        </button>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {!loading && payments.length > 0 && (
        <div className="px-6 py-3 bg-gray-50 border-t border-gray-100 flex items-center justify-between">
          <p className="text-xs text-gray-400">
            Showing <span className="font-semibold text-gray-600">{((page - 1) * LIMIT) + 1}–{Math.min(page * LIMIT, total)}</span> of <span className="font-semibold text-gray-600">{total}</span> settlement{total !== 1 ? 's' : ''}
          </p>
          <div className="flex items-center gap-3">
            <p className="text-xs text-gray-500">
              Total payable: <span className="font-bold text-gray-900">{formatCurrency(payments.filter(p => p.status !== 'settled').reduce((s: number, p: any) => s + p.netPayable, 0))}</span>
            </p>
            {pages > 1 && (
              <div className="flex gap-1">
                <button onClick={() => setPage(page - 1)} disabled={page === 1} className="px-3 py-1.5 text-xs font-medium border border-gray-200 rounded-lg bg-white hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors">Previous</button>
                {Array.from({ length: pages }, (_, i) => i + 1).filter(p => p === 1 || p === pages || Math.abs(p - page) <= 1).reduce((acc: (number|string)[], p, i, arr) => {
                  if (i > 0 && (p as number) - (arr[i-1] as number) > 1) acc.push('…');
                  acc.push(p); return acc;
                }, []).map((p, i) => p === '…'
                  ? <span key={`e${i}`} className="px-2 py-1.5 text-xs text-gray-400">…</span>
                  : <button key={p} onClick={() => setPage(p as number)} className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${page === p ? 'bg-primary-600 text-white' : 'border border-gray-200 bg-white hover:bg-gray-50 text-gray-600'}`}>{p}</button>
                )}
                <button onClick={() => setPage(page + 1)} disabled={page === pages} className="px-3 py-1.5 text-xs font-medium border border-gray-200 rounded-lg bg-white hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors">Next</button>
              </div>
            )}
          </div>
        </div>
      )}
      {confirmDelivery && (
        <ConfirmModal
          icon={<Truck className="w-6 h-6 text-white" />}
          iconBg="bg-gradient-to-br from-blue-500 to-blue-600"
          title="Confirm Delivery"
          subtitle={confirmDelivery.vendor}
          amountSub="This will trigger the settlement countdown"
          confirmLabel="Confirm Delivery"
          confirmCls="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700"
          loading={actioning}
          onConfirm={handleConfirmDelivery}
          onClose={() => setConfirmDelivery(null)}
        />
      )}
      {confirmSettle && (
        <ConfirmModal
          icon={<CheckCircle2 className="w-6 h-6 text-white" />}
          iconBg="bg-gradient-to-br from-green-500 to-emerald-600"
          title="Settle Payment"
          subtitle={confirmSettle.vendor}
          amount={formatCurrency(confirmSettle.amount)}
          amountSub="will be paid to vendor"
          confirmLabel="Settle"
          confirmCls="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700"
          loading={actioning}
          onConfirm={handleSettle}
          onClose={() => setConfirmSettle(null)}
        />
      )}
    </div>
  )
}
