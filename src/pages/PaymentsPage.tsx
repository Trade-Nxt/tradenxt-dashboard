import { useEffect, useState, useRef } from 'react'
import { api } from '@/services/api'
import { formatCurrency, formatDate } from '@/lib/utils'
import { CreditCard, Eye, AlertTriangle, CheckCircle, Clock, ChevronDown, ChevronUp, FileText, ArrowLeft, Download, Printer, IndianRupee, CalendarClock } from 'lucide-react'
import PaymentReceiptTemplate from '@/components/Invoice/PaymentReceiptTemplate'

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
  const [receiptData, setReceiptData] = useState<any>(null)
  const [showReceipt, setShowReceipt] = useState(false)
  const receiptRef = useRef<HTMLDivElement>(null)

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

  const handleGenerateReceipt = async (id: string) => {
    try {
      const res = await api.get(`/payment-cycles/${id}`)
      setReceiptData(res.data.data)
      setShowReceipt(true)
    } catch { alert('Failed to load receipt data') }
  }

  const handlePrint = () => window.print()

  const handleDownload = () => {
    // Use print-to-PDF via browser
    window.print()
  }

  const canPay = (cycle: any) => {
    return cycle.status === 'due' || cycle.status === 'overdue' || cycle.status === 'open'
  }

  const getDaysUntilDue = (dueDate: string) => {
    if (!dueDate) return null
    const now = new Date()
    const due = new Date(dueDate)
    const diff = Math.ceil((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
    return diff
  }

  const getDueBadge = (cycle: any) => {
    if (cycle.status === 'paid') return null
    const days = getDaysUntilDue(cycle.dueDate)
    if (days === null) return null
    if (days < 0) return { text: `Overdue by ${Math.abs(days)} day${Math.abs(days) !== 1 ? 's' : ''}`, cls: 'bg-red-50 text-red-700 border border-red-200' }
    if (days === 0) return { text: 'Due Today', cls: 'bg-amber-50 text-amber-700 border border-amber-200' }
    if (days <= 7) return { text: `Due in ${days} day${days !== 1 ? 's' : ''}`, cls: 'bg-amber-50 text-amber-700 border border-amber-200' }
    return { text: `Due in ${days} days`, cls: 'bg-blue-50 text-blue-700 border border-blue-200' }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
      </div>
    )
  }

  // Receipt preview mode
  if (showReceipt && receiptData) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between no-print">
          <button
            onClick={() => { setShowReceipt(false); setReceiptData(null) }}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900 text-sm font-medium"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Payments
          </button>
          <div className="flex items-center gap-3">
            <button
              onClick={handleDownload}
              className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 text-sm font-medium"
            >
              <Download className="w-4 h-4" /> Download PDF
            </button>
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 text-sm font-medium"
            >
              <Printer className="w-4 h-4" /> Print
            </button>
          </div>
        </div>
        <div className="card p-6 payment-receipt-preview">
          <PaymentReceiptTemplate
            cycle={receiptData}
            invoices={receiptData.invoiceDetails || []}
            company={null}
          />
        </div>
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
        <div className="space-y-5">
          {cycles.map((cycle) => {
            const dueBadge = getDueBadge(cycle)
            return (
            <div key={cycle._id} className="card overflow-hidden shadow-sm border border-gray-200">
              {/* Summary Row */}
              <div
                className="px-6 py-5 flex items-center gap-5 cursor-pointer hover:bg-gray-50 transition-colors"
                onClick={() => toggleExpand(cycle._id)}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-2">
                    <p className="text-base font-bold text-gray-900">
                      {cycle.customerId?.companyName || '—'} → {cycle.vendorId?.companyName || '—'}
                    </p>
                    <span className={`inline-flex items-center px-2.5 py-0.5 text-xs font-semibold rounded-full ${STATUS_STYLES[cycle.status]}`}>
                      {cycle.status === 'overdue' && <AlertTriangle className="w-3 h-3 mr-1" />}
                      {cycle.status.toUpperCase()}
                    </span>
                  </div>
                  <div className="flex items-center flex-wrap gap-x-5 gap-y-1 text-sm text-gray-600">
                    <span className="font-medium">Terms: {cycle.paymentTerms}</span>
                    <span>Period: {formatDate(cycle.cycleStart)} – {formatDate(cycle.cycleEnd)}</span>
                    <span>{cycle.invoices?.length || 0} invoice(s)</span>
                  </div>
                  {/* Due Date — highlighted */}
                  <div className="flex items-center gap-3 mt-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-gray-100 border border-gray-200 text-sm font-semibold text-gray-800">
                      <CalendarClock className="w-4 h-4 text-gray-500" />
                      Due: {formatDate(cycle.dueDate)}
                    </span>
                    {dueBadge && (
                      <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-md text-xs font-bold ${dueBadge.cls}`}>
                        <Clock className="w-3.5 h-3.5" />
                        {dueBadge.text}
                      </span>
                    )}
                  </div>
                </div>
                <div className="text-right flex-shrink-0 space-y-2">
                  <p className="text-2xl font-bold text-gray-900">{formatCurrency(cycle.totalAmount)}</p>
                  <div className="flex items-center justify-end gap-3">
                    <button
                      onClick={(e) => { e.stopPropagation(); handleGenerateReceipt(cycle._id) }}
                      className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors shadow-sm"
                    >
                      <FileText className="w-4 h-4" /> Receipt
                    </button>
                    {canPay(cycle) && (
                      <button
                        onClick={(e) => { e.stopPropagation(); handleMarkPaid(cycle._id) }}
                        disabled={paying}
                        className="inline-flex items-center gap-2 px-5 py-2 text-sm font-bold bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors shadow-sm"
                      >
                        <IndianRupee className="w-4 h-4" /> Pay
                      </button>
                    )}
                  </div>
                  {cycle.status === 'paid' && (
                    <p className="text-sm text-green-600 flex items-center justify-end gap-1 font-medium">
                      <CheckCircle className="w-4 h-4" /> Paid {cycle.paidAt ? formatDate(cycle.paidAt) : ''}
                    </p>
                  )}
                </div>
                {expandedId === cycle._id ? <ChevronUp className="w-5 h-5 text-gray-400" /> : <ChevronDown className="w-5 h-5 text-gray-400" />}
              </div>

              {/* Expanded Detail */}
              {expandedId === cycle._id && (
                <div className="border-t border-gray-200 bg-gray-50 px-6 py-5">
                  {loadingDetail ? (
                    <div className="flex justify-center py-6">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-600" />
                    </div>
                  ) : expandedData?.invoiceDetails ? (
                    <div>
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-4">Orders in this billing cycle</p>
                      <table className="min-w-full text-sm">
                        <thead>
                          <tr className="border-b border-gray-200">
                            <th className="text-left py-2.5 text-xs font-semibold text-gray-500 uppercase">Order #</th>
                            <th className="text-left py-2.5 text-xs font-semibold text-gray-500 uppercase">Items</th>
                            <th className="text-left py-2.5 text-xs font-semibold text-gray-500 uppercase">Delivered On</th>
                            <th className="text-right py-2.5 text-xs font-semibold text-gray-500 uppercase">Amount</th>
                            <th className="text-right py-2.5 text-xs font-semibold text-gray-500 uppercase">Invoice</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {expandedData.invoiceDetails.map((inv: any) => (
                            <tr key={inv._id} className="hover:bg-white transition-colors">
                              <td className="py-3.5 text-gray-900 font-semibold">{inv.orderId?.orderNumber || '—'}</td>
                              <td className="py-3.5 text-gray-700">
                                {(inv.items || []).length} item{(inv.items || []).length !== 1 ? 's' : ''}
                                <span className="text-xs text-gray-400 ml-1">
                                  ({(inv.items || []).map((i: any) => i.name).join(', ')})
                                </span>
                              </td>
                              <td className="py-3.5 text-gray-600">{inv.orderId?.status === 'delivered' ? formatDate(inv.invoiceDate) : '—'}</td>
                              <td className="py-3.5 text-right font-semibold text-gray-900">{formatCurrency(inv.totals?.grandTotal || inv.amount || 0)}</td>
                              <td className="py-3.5 text-right">
                                <button
                                  onClick={(e) => { e.stopPropagation(); window.location.href = `/invoices/${inv._id}` }}
                                  className="inline-flex items-center gap-1.5 text-sm font-medium text-primary-600 hover:text-primary-800"
                                >
                                  <Eye className="w-4 h-4" /> View
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot>
                          <tr className="border-t-2 border-gray-300">
                            <td colSpan={3} className="py-4 text-right font-bold text-gray-900 text-base">Total Payable</td>
                            <td className="py-4 text-right text-xl font-bold text-primary-700">{formatCurrency(expandedData.totalAmount)}</td>
                            <td></td>
                          </tr>
                        </tfoot>
                      </table>
                      {/* Pay button inside expanded section too */}
                      {canPay(cycle) && (
                        <div className="flex justify-end mt-4 pt-4 border-t border-gray-200">
                          <button
                            onClick={() => handleMarkPaid(cycle._id)}
                            disabled={paying}
                            className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-bold bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors shadow-sm"
                          >
                            <IndianRupee className="w-4 h-4" /> Pay {formatCurrency(expandedData.totalAmount)}
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-sm text-gray-400">No details available</p>
                  )}
                </div>
              )}
            </div>
          )
          })}
        </div>
      )}
    </div>
  )
}
