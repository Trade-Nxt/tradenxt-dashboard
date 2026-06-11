import { useEffect, useState } from 'react'
import { api } from '@/services/api'
import { formatCurrency, formatDate } from '@/lib/utils'
import { CreditCard, Eye, AlertTriangle, CheckCircle, Clock, ChevronDown, ChevronUp } from 'lucide-react'

const STATUS_STYLES: Record<string, string> = {
  open: 'bg-blue-100 text-blue-800',
  due: 'bg-amber-100 text-amber-800',
  overdue: 'bg-red-100 text-red-800',
  paid: 'bg-green-100 text-green-800',
}

export default function PaymentsPage() {
  const [cycles, setCycles] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('')
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [expandedData, setExpandedData] = useState<any>(null)
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [paying, setPaying] = useState(false)

  const fetchCycles = async () => {
    setLoading(true)
    try {
      const params: any = { limit: 50 }
      if (statusFilter) params.status = statusFilter
      const res = await api.get('/payment-cycles', { params })
      setCycles(res.data.data || [])
    } catch (e) { console.error(e) }
    setLoading(false)
  }

  useEffect(() => { fetchCycles() }, [statusFilter])

  const toggleExpand = async (id: string) => {
    if (expandedId === id) {
      setExpandedId(null)
      setExpandedData(null)
      return
    }
    setExpandedId(id)
    setLoadingDetail(true)
    try {
      const res = await api.get(`/payment-cycles/${id}`)
      setExpandedData(res.data.data)
    } catch { setExpandedData(null) }
    setLoadingDetail(false)
  }

  const handleMarkPaid = async (id: string) => {
    if (!confirm('Mark this payment cycle as paid?')) return
    setPaying(true)
    try {
      await api.post(`/payment-cycles/${id}/pay`)
      await fetchCycles()
      setExpandedId(null)
      setExpandedData(null)
    } catch (e: any) {
      alert(e.response?.data?.error || 'Failed to mark as paid')
    }
    setPaying(false)
  }

  const canPay = (cycle: any) => {
    return cycle.status === 'due' || cycle.status === 'overdue'
  }

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Payments</h1>
        <p className="text-gray-600">Track payment cycles grouped by billing period. All delivered orders within a cycle are consolidated here.</p>
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="flex gap-4">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 text-sm"
          >
            <option value="">All Status</option>
            <option value="open">Open (Collecting)</option>
            <option value="due">Due</option>
            <option value="overdue">Overdue</option>
            <option value="paid">Paid</option>
          </select>
        </div>
      </div>

      {/* Cycles List */}
      {cycles.length === 0 ? (
        <div className="card p-12 text-center">
          <CreditCard className="h-12 w-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">No payment cycles found</p>
        </div>
      ) : (
        <div className="space-y-4">
          {cycles.map((cycle) => (
            <div key={cycle._id} className="card overflow-hidden">
              {/* Summary Row */}
              <div
                className="px-6 py-4 flex items-center gap-4 cursor-pointer hover:bg-gray-50"
                onClick={() => toggleExpand(cycle._id)}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-1">
                    <p className="text-sm font-bold text-gray-900">
                      {cycle.customerId?.companyName || '—'} → {cycle.vendorId?.companyName || '—'}
                    </p>
                    <span className={`inline-flex px-2 py-0.5 text-xs font-semibold rounded-full ${STATUS_STYLES[cycle.status]}`}>
                      {cycle.status === 'overdue' && <AlertTriangle className="w-3 h-3 mr-1" />}
                      {cycle.status.toUpperCase()}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-gray-500">
                    <span>Terms: {cycle.paymentTerms}</span>
                    <span>Period: {formatDate(cycle.cycleStart)} – {formatDate(cycle.cycleEnd)}</span>
                    <span>Due: {formatDate(cycle.dueDate)}</span>
                    <span>{cycle.invoices?.length || 0} invoice(s)</span>
                  </div>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-lg font-bold text-gray-900">{formatCurrency(cycle.totalAmount)}</p>
                  {canPay(cycle) && (
                    <button
                      onClick={(e) => { e.stopPropagation(); handleMarkPaid(cycle._id) }}
                      disabled={paying}
                      className="mt-1 px-3 py-1 text-xs font-semibold bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
                    >
                      Mark as Paid
                    </button>
                  )}
                  {cycle.status === 'paid' && (
                    <p className="text-xs text-green-600 mt-1 flex items-center justify-end gap-1">
                      <CheckCircle className="w-3 h-3" /> Paid {cycle.paidAt ? formatDate(cycle.paidAt) : ''}
                    </p>
                  )}
                  {cycle.status === 'open' && (
                    <p className="text-xs text-blue-600 mt-1 flex items-center justify-end gap-1">
                      <Clock className="w-3 h-3" /> Collecting orders
                    </p>
                  )}
                </div>
                {expandedId === cycle._id ? <ChevronUp className="w-5 h-5 text-gray-400" /> : <ChevronDown className="w-5 h-5 text-gray-400" />}
              </div>

              {/* Expanded Detail */}
              {expandedId === cycle._id && (
                <div className="border-t border-gray-100 bg-gray-50 px-6 py-4">
                  {loadingDetail ? (
                    <div className="flex justify-center py-4">
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary-600" />
                    </div>
                  ) : expandedData?.invoiceDetails ? (
                    <div>
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Orders in this billing cycle</p>
                      <table className="min-w-full text-sm">
                        <thead>
                          <tr className="border-b border-gray-200">
                            <th className="text-left py-2 text-xs font-medium text-gray-500">Order #</th>
                            <th className="text-left py-2 text-xs font-medium text-gray-500">Items</th>
                            <th className="text-left py-2 text-xs font-medium text-gray-500">Delivered On</th>
                            <th className="text-right py-2 text-xs font-medium text-gray-500">Amount</th>
                            <th className="text-right py-2 text-xs font-medium text-gray-500">Invoice</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {expandedData.invoiceDetails.map((inv: any) => (
                            <tr key={inv._id}>
                              <td className="py-3 text-gray-900 font-medium">{inv.orderId?.orderNumber || '—'}</td>
                              <td className="py-3 text-gray-700">
                                {(inv.items || []).length} item{(inv.items || []).length !== 1 ? 's' : ''}
                                <span className="text-xs text-gray-400 ml-1">
                                  ({(inv.items || []).map((i: any) => i.name).join(', ')})
                                </span>
                              </td>
                              <td className="py-3 text-gray-600">{inv.orderId?.status === 'delivered' ? formatDate(inv.invoiceDate) : '—'}</td>
                              <td className="py-3 text-right font-semibold text-gray-900">{formatCurrency(inv.totals?.grandTotal || inv.amount || 0)}</td>
                              <td className="py-3 text-right">
                                <button
                                  onClick={(e) => { e.stopPropagation(); window.location.href = `/invoices/${inv._id}` }}
                                  className="inline-flex items-center gap-1 text-xs font-medium text-primary-600 hover:text-primary-800"
                                >
                                  <Eye className="w-3 h-3" /> View
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot>
                          <tr className="border-t-2 border-gray-300">
                            <td colSpan={3} className="py-3 text-right font-bold text-gray-900">Total Payable</td>
                            <td className="py-3 text-right text-lg font-bold text-primary-700">{formatCurrency(expandedData.totalAmount)}</td>
                            <td></td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  ) : (
                    <p className="text-sm text-gray-400">No details available</p>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
