import { useEffect, useState, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  ArrowLeft, CheckCircle, XCircle, FileText, Download,
  Package, Truck, Clock, Camera, Upload, X, RotateCcw,
  Building2, Calendar, Hash, AlertCircle, ChevronRight
} from 'lucide-react'
import { ordersApi } from '@/services/api'
import { invoiceService } from '@/services/invoiceService'
import { formatCurrency, formatDateTime } from '@/lib/utils'

const STATUS_STEPS = ['pending', 'approved', 'processing', 'shipped', 'delivered']

const STATUS_CONFIG: Record<string, { label: string; classes: string; icon: any; color: string }> = {
  pending:          { label: 'Pending',    classes: 'bg-amber-50 text-amber-700 border border-amber-200',   icon: Clock,        color: 'text-amber-500' },
  pending_approval: { label: 'Pending',    classes: 'bg-amber-50 text-amber-700 border border-amber-200',   icon: Clock,        color: 'text-amber-500' },
  approved:         { label: 'Approved',   classes: 'bg-sky-50 text-sky-700 border border-sky-200',         icon: CheckCircle,  color: 'text-sky-500' },
  processing:       { label: 'Processing', classes: 'bg-blue-50 text-blue-700 border border-blue-200',      icon: RotateCcw,    color: 'text-blue-500' },
  shipped:          { label: 'Shipped',    classes: 'bg-indigo-50 text-indigo-700 border border-indigo-200',icon: Truck,        color: 'text-indigo-500' },
  delivered:        { label: 'Delivered',  classes: 'bg-emerald-50 text-emerald-700 border border-emerald-200', icon: CheckCircle, color: 'text-emerald-500' },
  rejected:         { label: 'Rejected',   classes: 'bg-red-50 text-red-700 border border-red-200',         icon: XCircle,      color: 'text-red-500' },
  cancelled:        { label: 'Cancelled',  classes: 'bg-gray-100 text-gray-600 border border-gray-200',     icon: XCircle,      color: 'text-gray-400' },
}

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [order, setOrder] = useState<any>(null)
  const [invoice, setInvoice] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [showInvoiceModal, setShowInvoiceModal] = useState(false)
  const [invoiceData, setInvoiceData] = useState({ paymentTerms: 'Net 30', notes: '' })
  const [generating, setGenerating] = useState(false)
  const [updatingStatus, setUpdatingStatus] = useState(false)
  const [showRejectModal, setShowRejectModal] = useState(false)
  const [rejectionReason, setRejectionReason] = useState('')
  const [selectedImage, setSelectedImage] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [uploadingProof, setUploadingProof] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (id) { fetchOrder(); checkInvoice() }
  }, [id])

  const fetchOrder = async () => {
    try {
      const response = await ordersApi.getById(id!)
      setOrder(response.data.order)
    } catch (error) {
      console.error('Failed to fetch order:', error)
    } finally {
      setLoading(false)
    }
  }

  const checkInvoice = async () => {
    try {
      const response = await invoiceService.getInvoiceByOrderId(id!)
      setInvoice(response.invoice)
    } catch { /* no invoice yet */ }
  }

  const handleApprove = async () => {
    try {
      await ordersApi.approve(id!, 'Approved from order detail')
      fetchOrder()
    } catch (error) { console.error(error) }
  }

  const handleReject = async () => {
    if (!rejectionReason.trim()) return
    try {
      await ordersApi.reject(id!, rejectionReason)
      setShowRejectModal(false)
      setRejectionReason('')
      fetchOrder()
    } catch (error) { console.error(error) }
  }

  const handleGenerateInvoice = async () => {
    setGenerating(true)
    try {
      await invoiceService.generateInvoice(id!, invoiceData)
      setShowInvoiceModal(false)
      checkInvoice()
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to generate invoice')
    } finally {
      setGenerating(false)
    }
  }

  const handleStatusChange = async (newStatus: string) => {
    setUpdatingStatus(true)
    try {
      await ordersApi.updateStatus(id!, newStatus, `Status changed to ${newStatus}`)
      await fetchOrder()
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to update status')
    } finally {
      setUpdatingStatus(false)
    }
  }

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) { alert('Please select an image file'); return }
    if (file.size > 5 * 1024 * 1024) { alert('Image must be under 5MB'); return }
    setSelectedImage(file)
    setImagePreview(URL.createObjectURL(file))
  }

  const handleUploadProof = async () => {
    if (!selectedImage) return
    setUploadingProof(true)
    try {
      await ordersApi.uploadDeliveryProof(id!, selectedImage)
      setSelectedImage(null); setImagePreview(null)
      await fetchOrder()
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to upload proof')
    } finally {
      setUploadingProof(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="text-center">
          <div className="w-10 h-10 border-[3px] border-primary-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm text-gray-500">Loading order…</p>
        </div>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="text-center py-20">
        <div className="w-14 h-14 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <Package className="w-7 h-7 text-gray-400" />
        </div>
        <p className="font-semibold text-gray-700 mb-3">Order not found</p>
        <button onClick={() => navigate('/orders')} className="btn-primary">Back to Orders</button>
      </div>
    )
  }

  const cfg = STATUS_CONFIG[order.status] ?? STATUS_CONFIG['pending']
  const StatusIcon = cfg.icon
  const canGenerateInvoice = (order.approvalStatus === 'approved' || order.approvalStatus === 'not_required') && !invoice
  const currentStepIndex = STATUS_STEPS.indexOf(order.status)
  const isTerminal = ['rejected', 'cancelled'].includes(order.status)
  const subtotal = order.items.reduce((s: number, i: any) => s + (i.unitPrice * i.quantity), 0)
  const totalGst = order.items.reduce((s: number, i: any) => s + (i.gstAmount || 0), 0)

  return (
    <div className="space-y-6">

      {/* ── BREADCRUMB + HEADER ── */}
      <div>
        <div className="flex items-center gap-2 text-xs text-gray-400 mb-3">
          <button onClick={() => navigate('/orders')} className="hover:text-gray-600 transition-colors">Orders</button>
          <ChevronRight className="w-3 h-3" />
          <span className="text-gray-600 font-medium">{order.orderNumber}</span>
        </div>
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-gray-900">{order.orderNumber}</h1>
            <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full ${cfg.classes}`}>
              <StatusIcon style={{ width: '12px', height: '12px' }} />
              {cfg.label}
            </span>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            {order.approvalStatus === 'pending' && (
              <>
                <button onClick={handleApprove} className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
                  <CheckCircle className="w-4 h-4" /> Approve
                </button>
                <button onClick={() => setShowRejectModal(true)} className="flex items-center gap-2 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 px-4 py-2 rounded-lg text-sm font-medium transition-colors">
                  <XCircle className="w-4 h-4" /> Reject
                </button>
              </>
            )}
            {canGenerateInvoice && (
              <button onClick={() => setShowInvoiceModal(true)} className="btn-primary flex items-center gap-2 text-sm">
                <FileText className="w-4 h-4" /> Generate Invoice
              </button>
            )}
            {invoice && (
              <button onClick={() => navigate(`/invoices/${invoice._id}`)} className="btn-secondary flex items-center gap-2 text-sm">
                <Download className="w-4 h-4" /> View Invoice
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── STATUS TIMELINE ── */}
      {!isTerminal && (
        <div className="card p-5">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-4">Order Progress</p>
          <div className="flex items-center gap-0">
            {STATUS_STEPS.map((step, i) => {
              const done = i <= currentStepIndex
              const active = i === currentStepIndex
              const StepIcon = STATUS_CONFIG[step]?.icon || Clock
              return (
                <div key={step} className="flex items-center flex-1 last:flex-none">
                  <div className="flex flex-col items-center">
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center border-2 transition-all ${
                      active ? 'bg-primary-600 border-primary-600 shadow-lg shadow-primary-200' :
                      done   ? 'bg-emerald-500 border-emerald-500' :
                               'bg-white border-gray-200'
                    }`}>
                      <StepIcon className={`w-4 h-4 ${done || active ? 'text-white' : 'text-gray-300'}`} />
                    </div>
                    <p className={`text-[10px] font-semibold mt-1.5 capitalize ${active ? 'text-primary-600' : done ? 'text-emerald-600' : 'text-gray-400'}`}>
                      {step}
                    </p>
                  </div>
                  {i < STATUS_STEPS.length - 1 && (
                    <div className={`flex-1 h-0.5 mx-1 mb-4 ${i < currentStepIndex ? 'bg-emerald-400' : 'bg-gray-200'}`} />
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* ── INFO CARDS ROW ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Customer',       value: (order.customerId as any)?.companyName || 'N/A', icon: Building2 },
          { label: 'Order Date',     value: new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }), icon: Calendar },
          { label: 'Approval',       value: order.approvalStatus?.replace('_', ' ') || '—', icon: CheckCircle },
          { label: 'Grand Total',    value: formatCurrency(order.totals?.grandTotal || 0), icon: Hash },
        ].map(c => (
          <div key={c.label} className="card p-4">
            <div className="flex items-center gap-2 mb-2">
              <c.icon className="w-4 h-4 text-gray-400" />
              <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">{c.label}</p>
            </div>
            <p className="text-sm font-bold text-gray-900 capitalize">{c.value}</p>
          </div>
        ))}
      </div>

      {/* ── ORDER ITEMS ── */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-2">
          <Package className="w-4 h-4 text-gray-400" />
          <h2 className="font-semibold text-gray-900">Order Items</h2>
          <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full ml-1">{order.items.length}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                {['Product', 'Qty', 'Unit Price', 'GST', 'Total'].map((h, i) => (
                  <th key={h} className={`px-5 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-widest ${i === 0 ? 'text-left' : 'text-right'}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {order.items.map((item: any, i: number) => (
                <tr key={i} className="hover:bg-gray-50/50 transition-colors">
                  <td className="px-5 py-3.5">
                    <p className="text-sm font-semibold text-gray-900">{item.name || item.productId?.name}</p>
                    {item.sku && <p className="text-xs text-gray-400 mt-0.5">SKU: {item.sku}</p>}
                  </td>
                  <td className="px-5 py-3.5 text-right text-sm text-gray-700">{item.quantity}</td>
                  <td className="px-5 py-3.5 text-right text-sm text-gray-700">{formatCurrency(item.unitPrice)}</td>
                  <td className="px-5 py-3.5 text-right">
                    {item.gstRate ? (
                      <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{item.gstRate}%</span>
                    ) : <span className="text-xs text-gray-400">—</span>}
                  </td>
                  <td className="px-5 py-3.5 text-right text-sm font-bold text-gray-900">{formatCurrency(item.totalAmount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {/* Totals */}
        <div className="px-5 py-4 border-t border-gray-100 bg-gray-50 flex justify-end">
          <div className="w-64 space-y-2">
            <div className="flex justify-between text-sm text-gray-600">
              <span>Subtotal</span>
              <span className="font-medium">{formatCurrency(subtotal)}</span>
            </div>
            {totalGst > 0 && (
              <div className="flex justify-between text-sm text-gray-600">
                <span>GST</span>
                <span className="font-medium">{formatCurrency(totalGst)}</span>
              </div>
            )}
            <div className="flex justify-between text-base font-bold text-gray-900 pt-2 border-t border-gray-200">
              <span>Grand Total</span>
              <span className="text-primary-600">{formatCurrency(order.totals?.grandTotal || 0)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── STATUS MANAGEMENT ── */}
      {!isTerminal && order.status !== 'delivered' && (
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-4">
            <Truck className="w-4 h-4 text-gray-400" />
            <h2 className="font-semibold text-gray-900">Update Status</h2>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            {order.status === 'approved' && (
              <button onClick={() => handleStatusChange('processing')} disabled={updatingStatus} className="btn-primary flex items-center gap-2 text-sm disabled:opacity-50">
                <RotateCcw className="w-4 h-4" /> Mark Processing
              </button>
            )}
            {order.status === 'processing' && (
              <button onClick={() => handleStatusChange('shipped')} disabled={updatingStatus} className="btn-primary flex items-center gap-2 text-sm disabled:opacity-50">
                <Truck className="w-4 h-4" /> Mark Shipped
              </button>
            )}
            {order.status === 'shipped' && (
              <>
                <button
                  onClick={() => handleStatusChange('delivered')}
                  disabled={updatingStatus || !order.deliveryProof?.imageUrl}
                  className="btn-primary flex items-center gap-2 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <CheckCircle className="w-4 h-4" /> Mark Delivered
                </button>
                {!order.deliveryProof?.imageUrl && (
                  <div className="flex items-center gap-2 text-sm text-amber-600 bg-amber-50 border border-amber-200 px-3 py-2 rounded-lg">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    Upload delivery proof first
                  </div>
                )}
              </>
            )}
            {updatingStatus && <span className="text-sm text-gray-500 animate-pulse">Updating…</span>}
          </div>
        </div>
      )}

      {/* ── DELIVERY PROOF ── */}
      {order.deliveryProof?.imageUrl ? (
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-2">
            <Camera className="w-4 h-4 text-gray-400" />
            <h2 className="font-semibold text-gray-900">Delivery Proof</h2>
            <span className="text-xs text-emerald-600 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full ml-1 font-semibold">Uploaded</span>
          </div>
          <div className="p-5">
            <img src={order.deliveryProof.imageUrl} alt="Delivery proof" className="max-w-lg w-full rounded-xl border border-gray-200 shadow-sm" />
            <p className="text-xs text-gray-400 mt-3">Uploaded {formatDateTime(order.deliveryProof.uploadedAt)}</p>
          </div>
        </div>
      ) : order.status === 'shipped' && (
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-4">
            <Camera className="w-4 h-4 text-gray-400" />
            <h2 className="font-semibold text-gray-900">Upload Delivery Proof</h2>
          </div>
          <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImageSelect} className="hidden" id="delivery-proof-input" />
          {!imagePreview ? (
            <label htmlFor="delivery-proof-input" className="flex flex-col items-center justify-center border-2 border-dashed border-gray-200 rounded-xl p-10 cursor-pointer hover:border-primary-400 hover:bg-primary-50/30 transition-all">
              <div className="w-12 h-12 bg-gray-100 rounded-xl flex items-center justify-center mb-3">
                <Upload className="w-6 h-6 text-gray-400" />
              </div>
              <p className="text-sm font-medium text-gray-700">Click to upload delivery photo</p>
              <p className="text-xs text-gray-400 mt-1">PNG, JPG up to 5MB</p>
            </label>
          ) : (
            <div>
              <div className="relative inline-block mb-4">
                <img src={imagePreview} alt="Preview" className="max-w-md w-full rounded-xl border border-gray-200 shadow-sm" />
                <button onClick={() => { setSelectedImage(null); setImagePreview(null); if (fileInputRef.current) fileInputRef.current.value = '' }} className="absolute top-2 right-2 w-7 h-7 bg-red-500 hover:bg-red-600 text-white rounded-full flex items-center justify-center transition-colors">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <button onClick={handleUploadProof} disabled={uploadingProof} className="btn-primary flex items-center gap-2 text-sm disabled:opacity-50">
                <Upload className="w-4 h-4" />
                {uploadingProof ? 'Uploading…' : 'Upload Proof'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* ── REJECT MODAL ── */}
      {showRejectModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6">
            <div className="w-12 h-12 bg-red-50 rounded-2xl flex items-center justify-center mb-4">
              <XCircle className="w-6 h-6 text-red-500" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-1">Reject Order</h3>
            <p className="text-gray-500 text-sm mb-4">Please provide a reason for rejecting <span className="font-semibold text-gray-700">{order.orderNumber}</span>.</p>
            <textarea
              value={rejectionReason}
              onChange={e => setRejectionReason(e.target.value)}
              rows={3}
              placeholder="Reason for rejection…"
              className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-red-400 focus:border-red-400 mb-4 resize-none"
            />
            <div className="flex gap-3">
              <button onClick={() => { setShowRejectModal(false); setRejectionReason('') }} className="flex-1 btn-secondary">Cancel</button>
              <button onClick={handleReject} disabled={!rejectionReason.trim()} className="flex-1 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-medium transition-colors disabled:opacity-50">
                Reject Order
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── GENERATE INVOICE MODAL ── */}
      {showInvoiceModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6">
            <div className="w-12 h-12 bg-primary-50 rounded-2xl flex items-center justify-center mb-4">
              <FileText className="w-6 h-6 text-primary-600" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-4">Generate Invoice</h3>
            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Payment Terms</label>
                <select
                  value={invoiceData.paymentTerms}
                  onChange={e => setInvoiceData({ ...invoiceData, paymentTerms: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                >
                  {['Net 15', 'Net 30', 'Net 45', 'Net 60'].map(t => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Notes (Optional)</label>
                <textarea
                  value={invoiceData.notes}
                  onChange={e => setInvoiceData({ ...invoiceData, notes: e.target.value })}
                  rows={3}
                  placeholder="Add notes for the customer…"
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 resize-none"
                />
              </div>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setShowInvoiceModal(false)} className="flex-1 btn-secondary" disabled={generating}>Cancel</button>
              <button onClick={handleGenerateInvoice} disabled={generating} className="flex-1 btn-primary disabled:opacity-50">
                {generating ? 'Generating…' : 'Generate'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
