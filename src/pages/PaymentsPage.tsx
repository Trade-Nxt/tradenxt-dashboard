import { useEffect, useState } from 'react'
import { api } from '@/services/api'
import { formatCurrency, formatDate } from '@/lib/utils'
import { CreditCard, IndianRupee, CheckCircle, Clock, AlertTriangle, Wallet, ArrowDownToLine, ArrowUpFromLine } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

type Tab = 'receivables' | 'payables'

export default function PaymentsPage() {
  const [tab, setTab] = useState<Tab>('receivables')
  const [escrow, setEscrow] = useState<any>(null)
  const navigate = useNavigate()

  useEffect(() => {
    api.get('/payments/escrow').then(r => setEscrow(r.data.data)).catch(() => {})
  }, [])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Payments</h1>
        <p className="text-gray-600">Manage client receivables and vendor payables. TradeNXT Principal Model.</p>
      </div>

      {/* Escrow Summary */}
      {escrow && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div onClick={() => navigate('/wallet')} className="cursor-pointer hover:ring-2 hover:ring-primary-300 rounded-xl transition-all">
            <SummaryCard icon={Wallet} label="Escrow Balance" value={escrow.escrowBalance} color="blue" />
          </div>
          <SummaryCard icon={ArrowDownToLine} label="Client Pending" value={escrow.clientPendingTotal} color="amber" />
          <SummaryCard icon={ArrowUpFromLine} label="Vendor Pending" value={escrow.vendorPendingTotal} color="violet" />
          <SummaryCard icon={IndianRupee} label="Margin Earned" value={escrow.marginEarned + escrow.platformFeesEarned} color="green" />
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex gap-6">
          <button onClick={() => setTab('receivables')} className={`pb-3 text-sm font-medium border-b-2 transition-colors ${tab === 'receivables' ? 'border-primary-600 text-primary-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
            Client Receivables
          </button>
          <button onClick={() => setTab('payables')} className={`pb-3 text-sm font-medium border-b-2 transition-colors ${tab === 'payables' ? 'border-primary-600 text-primary-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
            Vendor Payables
          </button>
        </nav>
      </div>

      {tab === 'receivables' && <ClientReceivablesTab />}
      {tab === 'payables' && <VendorPayablesTab />}
    </div>
  )
}

function SummaryCard({ icon: Icon, label, value, color }: { icon: any; label: string; value: number; color: string }) {
  const colors: Record<string, string> = { blue: 'bg-blue-50 text-blue-600', amber: 'bg-amber-50 text-amber-600', violet: 'bg-violet-50 text-violet-600', green: 'bg-green-50 text-green-600' }
  return (
    <div className="card p-4 flex items-center gap-3">
      <div className={`p-2.5 rounded-lg ${colors[color]}`}><Icon className="w-5 h-5" /></div>
      <div>
        <p className="text-xs text-gray-500">{label}</p>
        <p className="text-lg font-bold text-gray-900">{formatCurrency(value || 0)}</p>
      </div>
    </div>
  )
}

// ─── Client Receivables ───────────────────────────────────────────────────────

function ClientReceivablesTab() {
  const [payments, setPayments] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('')

  const fetch = async () => {
    setLoading(true)
    try {
      const params: any = { limit: 50 }
      if (filter) params.status = filter
      const res = await api.get('/payments/client', { params })
      setPayments(res.data.data || [])
    } catch {}
    setLoading(false)
  }

  useEffect(() => { fetch() }, [filter])

  const handleMarkPaid = async (id: string) => {
    if (!confirm('Mark this payment as received from client?')) return
    try {
      await api.post(`/payments/client/${id}/pay`)
      fetch()
    } catch (e: any) { alert(e.response?.data?.error || 'Failed') }
  }

  if (loading) return <Loader />

  return (
    <div className="space-y-4">
      <div className="flex gap-4 items-center">
        <select value={filter} onChange={e => setFilter(e.target.value)} className="px-3 py-2 border rounded-lg text-sm">
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="invoiced">Invoiced</option>
          <option value="paid">Paid</option>
          <option value="overdue">Overdue</option>
        </select>
      </div>

      {payments.length === 0 ? (
        <EmptyState text="No client payments found" />
      ) : (
        <div className="card overflow-hidden">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Payment ID</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Client</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Order</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Placed By</th>
                <th className="px-4 py-3 text-right font-medium text-gray-500">Vendor Price</th>
                <th className="px-4 py-3 text-right font-medium text-gray-500">Margin</th>
                <th className="px-4 py-3 text-right font-medium text-gray-500">TradeNXT Price</th>
                <th className="px-4 py-3 text-right font-medium text-gray-500">Total Due</th>
                <th className="px-4 py-3 text-center font-medium text-gray-500">Status</th>
                <th className="px-4 py-3 text-right font-medium text-gray-500">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {payments.map(p => (
                <tr key={p._id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-semibold text-primary-600">{p.paymentNumber || '—'}</td>
                  <td className="px-4 py-3 font-medium text-gray-900">{p.customerId?.companyName || '—'}</td>
                  <td className="px-4 py-3 text-gray-700">{p.orderId?.orderNumber || '—'}</td>
                  <td className="px-4 py-3">
                    {p.orderId?.placedBy ? (
                      <div>
                        <p className="text-sm text-gray-900">{p.orderId.placedBy.firstName} {p.orderId.placedBy.lastName}</p>
                        <p className="text-[10px] text-gray-400 uppercase">{p.orderId.placedBy.userType?.replace('_', ' ')}</p>
                      </div>
                    ) : <span className="text-xs text-gray-400">—</span>}
                  </td>
                  <td className="px-4 py-3 text-right text-gray-600">{formatCurrency(p.vendorPrice)}</td>
                  <td className="px-4 py-3 text-right text-green-600 font-medium">{formatCurrency(p.marginApplied)}</td>
                  <td className="px-4 py-3 text-right font-medium">{formatCurrency(p.tradeNxtPrice)}</td>
                  <td className="px-4 py-3 text-right font-bold text-gray-900">{formatCurrency(p.totalDue)}</td>
                  <td className="px-4 py-3 text-center"><StatusBadge status={p.status} /></td>
                  <td className="px-4 py-3 text-right">
                    {p.status !== 'paid' && (
                      <button onClick={() => handleMarkPaid(p._id)} className="px-3 py-1 text-xs font-medium bg-green-600 text-white rounded hover:bg-green-700">
                        Mark Paid
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

// ─── Vendor Payables ──────────────────────────────────────────────────────────

function VendorPayablesTab() {
  const [payments, setPayments] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('')

  const fetch = async () => {
    setLoading(true)
    try {
      const params: any = { limit: 50 }
      if (filter) params.status = filter
      const res = await api.get('/payments/vendor', { params })
      setPayments(res.data.data || [])
    } catch {}
    setLoading(false)
  }

  useEffect(() => { fetch() }, [filter])

  const handleSettle = async (id: string) => {
    if (!confirm('Mark this vendor payment as settled?')) return
    try {
      await api.post(`/payments/vendor/${id}/settle`)
      fetch()
    } catch (e: any) { alert(e.response?.data?.error || 'Failed') }
  }

  const handleConfirmDelivery = async (id: string) => {
    if (!confirm('Confirm delivery for this order? This will trigger settlement countdown.')) return
    try {
      await api.post(`/payments/vendor/${id}/confirm-delivery`)
      fetch()
    } catch (e: any) { alert(e.response?.data?.error || 'Failed') }
  }

  if (loading) return <Loader />

  return (
    <div className="space-y-4">
      <div className="flex gap-4 items-center">
        <select value={filter} onChange={e => setFilter(e.target.value)} className="px-3 py-2 border rounded-lg text-sm">
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="delivery_confirmed">Delivery Confirmed</option>
          <option value="settled">Settled</option>
          <option value="on_hold">On Hold</option>
        </select>
      </div>

      {payments.length === 0 ? (
        <EmptyState text="No vendor payments found" />
      ) : (
        <div className="card overflow-hidden">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Settlement ID</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Vendor</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Order</th>
                <th className="px-4 py-3 text-right font-medium text-gray-500">Vendor Price</th>
                <th className="px-4 py-3 text-right font-medium text-gray-500">Platform Fee</th>
                <th className="px-4 py-3 text-right font-medium text-gray-500">Net Payable</th>
                <th className="px-4 py-3 text-center font-medium text-gray-500">Status</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Settlement</th>
                <th className="px-4 py-3 text-right font-medium text-gray-500">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {payments.map(p => (
                <tr key={p._id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-semibold text-primary-600">{p.settlementNumber || '—'}</td>
                  <td className="px-4 py-3 font-medium text-gray-900">{p.vendorId?.companyName || '—'}</td>
                  <td className="px-4 py-3 text-gray-700">{p.orderId?.orderNumber || '—'}</td>
                  <td className="px-4 py-3 text-right text-gray-800">{formatCurrency(p.vendorPrice)}</td>
                  <td className="px-4 py-3 text-right text-amber-600">{formatCurrency(p.platformFeeAmount)} ({p.platformFeePercent}%)</td>
                  <td className="px-4 py-3 text-right font-bold text-gray-900">{formatCurrency(p.netPayable)}</td>
                  <td className="px-4 py-3 text-center"><VendorStatusBadge status={p.status} /></td>
                  <td className="px-4 py-3 text-gray-600 text-xs">{p.settlementDate ? formatDate(p.settlementDate) : '—'}</td>
                  <td className="px-4 py-3 text-right space-x-2">
                    {p.status === 'pending' && (
                      <button onClick={() => handleConfirmDelivery(p._id)} className="px-3 py-1 text-xs font-medium bg-blue-600 text-white rounded hover:bg-blue-700">
                        Confirm Delivery
                      </button>
                    )}
                    {p.status === 'delivery_confirmed' && (
                      <button onClick={() => handleSettle(p._id)} className="px-3 py-1 text-xs font-medium bg-green-600 text-white rounded hover:bg-green-700">
                        Settle
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

// ─── Shared Components ────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    pending: 'bg-gray-100 text-gray-700',
    invoiced: 'bg-blue-100 text-blue-800',
    paid: 'bg-green-100 text-green-800',
    overdue: 'bg-red-100 text-red-800',
  }
  return <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${styles[status] || 'bg-gray-100 text-gray-600'}`}>{status.toUpperCase()}</span>
}

function VendorStatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    pending: 'bg-gray-100 text-gray-700',
    delivery_confirmed: 'bg-blue-100 text-blue-800',
    settled: 'bg-green-100 text-green-800',
    on_hold: 'bg-amber-100 text-amber-800',
  }
  const labels: Record<string, string> = { pending: 'PENDING', delivery_confirmed: 'DELIVERED', settled: 'SETTLED', on_hold: 'ON HOLD' }
  return <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${styles[status] || 'bg-gray-100 text-gray-600'}`}>{labels[status] || status.toUpperCase()}</span>
}

function Loader() {
  return <div className="flex justify-center py-8"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" /></div>
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="card p-12 text-center">
      <CreditCard className="w-12 h-12 text-gray-300 mx-auto mb-3" />
      <p className="text-gray-500">{text}</p>
    </div>
  )
}
