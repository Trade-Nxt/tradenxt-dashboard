import { useEffect, useState, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  ArrowLeft, CheckCircle, XCircle, FileText, Download,
  Package, Truck, Clock, Camera, Upload, X, RotateCcw,
  Building2, Calendar, Hash, AlertCircle, ChevronRight, ClipboardList,
  Zap, User, ChevronDown
} from 'lucide-react'
import { ordersApi, hsnApi, routingApi } from '@/services/api'
import { invoiceService } from '@/services/invoiceService'
import { formatCurrency, formatDateTime } from '@/lib/utils'
import { useNotification } from '@/hooks/useNotification'

const STATUS_STEPS = ['pending', 'approved', 'pending_quote_approval', 'processing', 'shipped', 'delivered']

const STATUS_CONFIG: Record<string, { label: string; classes: string; icon: any; color: string }> = {
  pending:          { label: 'Pending',    classes: 'bg-amber-50 text-amber-700 border border-amber-200',   icon: Clock,        color: 'text-amber-500' },
  pending_approval: { label: 'Pending',    classes: 'bg-amber-50 text-amber-700 border border-amber-200',   icon: Clock,        color: 'text-amber-500' },
  approved:         { label: 'Approved',   classes: 'bg-sky-50 text-sky-700 border border-sky-200',         icon: CheckCircle,  color: 'text-sky-500' },
  pending_quote_approval: { label: 'Quote Review', classes: 'bg-purple-50 text-purple-700 border border-purple-200', icon: Clock, color: 'text-purple-500' },
  quote_rejected:   { label: 'Quote Rejected', classes: 'bg-red-50 text-red-700 border border-red-200', icon: XCircle, color: 'text-red-500' },
  processing:       { label: 'Processing', classes: 'bg-blue-50 text-blue-700 border border-blue-200',      icon: RotateCcw,    color: 'text-blue-500' },
  shipped:          { label: 'Shipped',    classes: 'bg-indigo-50 text-indigo-700 border border-indigo-200',icon: Truck,        color: 'text-indigo-500' },
  delivered:        { label: 'Delivered',  classes: 'bg-emerald-50 text-emerald-700 border border-emerald-200', icon: CheckCircle, color: 'text-emerald-500' },
  rejected:         { label: 'Rejected',   classes: 'bg-red-50 text-red-700 border border-red-200',         icon: XCircle,      color: 'text-red-500' },
  cancelled:        { label: 'Cancelled',  classes: 'bg-gray-100 text-gray-600 border border-gray-200',     icon: XCircle,      color: 'text-gray-400' },
}

export default function OrderDetailPage() {
  const { notify, NotificationBanner } = useNotification()
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [order, setOrder] = useState<any>(null)
  const [invoice, setInvoice] = useState<any>(null)
  const [challan, setChallan] = useState<any>(null)
  const [generatingChallan, setGeneratingChallan] = useState(false)
  const [loading, setLoading] = useState(true)
  const [showInvoiceModal, setShowInvoiceModal] = useState(false)
  const [invoiceData, setInvoiceData] = useState({ paymentTerms: 'Net 30', notes: '' })
  const [generating, setGenerating] = useState(false)
  const [updatingStatus, setUpdatingStatus] = useState(false)
  const [showRejectModal, setShowRejectModal] = useState(false)
  const [rejectionReason, setRejectionReason] = useState('')
  const [quotingPrice, setQuotingPrice] = useState(false)
  const [quotePriceInput, setQuotePriceInput] = useState('')
  const [quotePriceError, setQuotePriceError] = useState('')
  const [hsnInput, setHsnInput] = useState('')
  const [hsnResults, setHsnResults] = useState<any[]>([])
  const [hsnResolved, setHsnResolved] = useState<any>(null)
  const [hsnLoading, setHsnLoading] = useState(false)
  const [selectedImage, setSelectedImage] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [uploadingProof, setUploadingProof] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Vendor assignment state
  const [eligibleVendors, setEligibleVendors] = useState<any[]>([])
  const [vendorLoading, setVendorLoading] = useState(false)
  const [vendorAssignments, setVendorAssignments] = useState<Record<string, string>>({}) // itemId -> vendorId
  const [assigning, setAssigning] = useState(false)
  const [assignSuccess, setAssignSuccess] = useState('')
  const [assignError, setAssignError] = useState('')

  useEffect(() => {
    if (id) { fetchOrder(); checkInvoice(); checkChallan() }
  }, [id])

  // Derive vendorConfirmed from backend data — vendors already assigned
  const vendorConfirmed = !!(order?.vendors && order.vendors.length > 0)

  useEffect(() => {
    if (order && (order.approvalStatus === 'pending' || order.routingStatus === 'pending') && order.orderType !== 'adhoc' && order.items?.length > 0 && !vendorConfirmed) {
      loadEligibleVendors()
    }
  }, [order?._id, order?.approvalStatus, order?.routingStatus, vendorConfirmed])

  // Auto-select first vendor for each item when eligible vendors load
  useEffect(() => {
    if (eligibleVendors.length > 0 && order?.items?.length > 0 && !vendorConfirmed) {
      const defaults: Record<string, string> = {}
      for (const item of order.items) {
        const itemId = item._id?.toString()
        if (itemId && !vendorAssignments[itemId]) {
          defaults[itemId] = eligibleVendors[0].vendorId
        }
      }
      if (Object.keys(defaults).length > 0) {
        setVendorAssignments(prev => ({ ...prev, ...defaults }))
      }
    }
  }, [eligibleVendors, order?.items, vendorConfirmed])

  const loadEligibleVendors = async () => {
    setVendorLoading(true)
    try {
      const res = await routingApi.getEligibleVendors(id!)
      setEligibleVendors(res.data.data || [])
    } catch { /* non-fatal */ }
    finally { setVendorLoading(false) }
  }

  const handleAutoAssign = async () => {
    setAssigning(true); setAssignError(''); setAssignSuccess('')
    try {
      const res = await routingApi.autoAssign(id!)
      if (res.data.success) {
        setAssignSuccess(`Auto-assigned to ${res.data.data?.[0]?.vendorName || 'vendor'} successfully`)
        fetchOrder()
      } else {
        setAssignError(res.data.error || 'Auto-assignment failed')
      }
    } catch (e: any) {
      setAssignError(e.response?.data?.error || 'Auto-assignment failed')
    } finally { setAssigning(false) }
  }

  const handleConfirmAssignment = async () => {
    if (!order) return
    const entries = Object.entries(vendorAssignments).filter(([, v]) => v)
    if (entries.length === 0) { setAssignError('Please select at least one vendor'); return }
    setAssigning(true); setAssignError(''); setAssignSuccess('')
    try {
      // Group items by vendor
      const grouped: Record<string, string[]> = {}
      for (const [itemId, vendorId] of entries) {
        if (!grouped[vendorId]) grouped[vendorId] = []
        grouped[vendorId].push(itemId)
      }
      const assignments = Object.entries(grouped).map(([vendorId, itemIds]) => ({ vendorId, itemIds }))
      if (assignments.length === 1) {
        await routingApi.manualAssign(id!, assignments[0].vendorId, assignments[0].itemIds)
      } else {
        await routingApi.splitOrder(id!, assignments)
      }
      setAssignSuccess('Vendor(s) assigned successfully')
      fetchOrder()
    } catch (e: any) {
      setAssignError(e.response?.data?.error || 'Assignment failed')
    } finally { setAssigning(false) }
  }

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

  const checkChallan = async () => {
    try {
      const { challansApi } = await import('@/services/api')
      const res = await challansApi.getByOrder(id!)
      setChallan(res.data.data)
    } catch { /* no challan yet */ }
  }

  const handleGenerateChallan = async () => {
    setGeneratingChallan(true)
    try {
      const { challansApi } = await import('@/services/api')
      const res = await challansApi.generate(id!)
      setChallan(res.data.data)
      notify.success(`Delivery Challan ${res.data.data.challanNumber} generated successfully.`)
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to generate challan')
    } finally {
      setGeneratingChallan(false)
    }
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

  const handleQuotePrice = async () => {
    const val = parseFloat(quotePriceInput)
    if (!quotePriceInput || isNaN(val) || val <= 0) {
      setQuotePriceError('Please enter a valid price greater than 0')
      return
    }
    if (!hsnResolved) {
      setQuotePriceError('Please select a valid HSN code')
      return
    }
    setQuotePriceError('')
    setQuotingPrice(true)
    try {
      await ordersApi.quotePrice(id!, val, hsnResolved.hsnCode)
      setQuotePriceInput(''); setHsnInput(''); setHsnResolved(null); setHsnResults([])
      await fetchOrder()
    } catch (error: any) {
      setQuotePriceError(error.response?.data?.error || error.response?.data?.message || 'Failed to set price')
    } finally {
      setQuotingPrice(false)
    }
  }

  const handleHsnSearch = async (val: string) => {
    setHsnInput(val); setHsnResolved(null); setHsnResults([])
    if (val.length < 2) return
    setHsnLoading(true)
    try {
      if (/^\d{8}$/.test(val)) {
        const res = await hsnApi.lookup(val)
        if (res.data.success && res.data.data) { setHsnResolved(res.data.data); setHsnResults([]) }
      } else {
        const res = await hsnApi.search(val)
        if (res.data.success) setHsnResults(res.data.data || [])
      }
    } catch {}
    finally { setHsnLoading(false) }
  }

  const selectHsn = (h: any) => { setHsnResolved(h); setHsnInput(h.hsnCode); setHsnResults([]) }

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
      const res = await ordersApi.updateStatus(id!, newStatus, `Status changed to ${newStatus}`)
      if (newStatus === 'shipped' && res.data.deliveryChallanNumber) {
        await checkChallan()
        notify.success(`Order marked as shipped. Delivery Challan ${res.data.deliveryChallanNumber} has been generated.`)
      }
      await fetchOrder()
      await checkChallan()
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to update status')
    } finally {
      setUpdatingStatus(false)
    }
  }

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!['image/jpeg', 'image/png'].includes(file.type)) { alert('Only JPG, JPEG, and PNG images are allowed'); return }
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
  const isTerminal = ['rejected', 'cancelled', 'quote_rejected'].includes(order.status)
  const isAdhoc = order.orderType === 'adhoc'
  const subtotal = isAdhoc
    ? (order.totals?.subtotal ?? order.totals?.grandTotal ?? 0)
    : order.items.reduce((s: number, i: any) => s + (i.unitPrice * i.quantity), 0)
  const totalGst = isAdhoc
    ? 0
    : order.items.reduce((s: number, i: any) => s + (i.gstAmount || 0), 0)

  return (
    <div className="space-y-6">
      {NotificationBanner}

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
            {isAdhoc && (
              <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full bg-amber-100 text-amber-700 border border-amber-200">
                <ClipboardList style={{ width: '12px', height: '12px' }} />
                Ad-Hoc Request
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            {order.approvalStatus === 'pending' && (
              <>
                <button onClick={handleApprove} disabled={!isAdhoc && !vendorConfirmed} className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
                  <CheckCircle className="w-4 h-4" /> Approve
                </button>
                <button onClick={() => setShowRejectModal(true)} className="flex items-center gap-2 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 px-4 py-2 rounded-lg text-sm font-medium transition-colors">
                  <XCircle className="w-4 h-4" /> Reject
                </button>
              </>
            )}
            {canGenerateInvoice && (
              <button onClick={() => setShowInvoiceModal(true)} className="btn-primary flex items-center gap-2 text-sm">
                <FileText className="w-4 h-4" /> Outbound Invoice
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

      {/* ── BILL TO / SHIP TO ── */}
      {order.billingAddress?.addressLine1 && (
        <div className="card p-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Bill To</p>
              {order.gstTradeName && <p className="text-sm font-semibold text-gray-900">{order.gstTradeName}</p>}
              {order.branchGstin && <p className="text-xs text-gray-500 mb-1">GSTIN: {order.branchGstin}</p>}
              <p className="text-sm text-gray-700">{order.billingAddress.addressLine1}</p>
              {order.billingAddress.addressLine2 && <p className="text-sm text-gray-700">{order.billingAddress.addressLine2}</p>}
              <p className="text-sm text-gray-700">{order.billingAddress.city}, {order.billingAddress.state} – {order.billingAddress.pincode}</p>
              <p className="text-sm text-gray-500">{order.billingAddress.country}</p>
            </div>
            <div className="sm:border-l sm:border-gray-100 sm:pl-6">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Ship To</p>
              {order.shippingAddress?.addressLine1 ? (
                <>
                  <p className="text-sm text-gray-700">{order.shippingAddress.addressLine1}</p>
                  {order.shippingAddress.addressLine2 && <p className="text-sm text-gray-700">{order.shippingAddress.addressLine2}</p>}
                  <p className="text-sm text-gray-700">{order.shippingAddress.city}, {order.shippingAddress.state} – {order.shippingAddress.pincode}</p>
                  <p className="text-sm text-gray-500">{order.shippingAddress.country}</p>
                </>
              ) : (
                <p className="text-sm text-gray-400 italic">Same as billing address</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── AD-HOC DETAILS ── */}
      {isAdhoc && order.adhocDetails && (
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-2">
            <ClipboardList className="w-4 h-4 text-amber-500" />
            <h2 className="font-semibold text-gray-900">Ad-Hoc Request Details</h2>
            <span className={`text-xs font-bold px-2 py-0.5 rounded-full ml-1 ${
              order.adhocDetails.urgency === 'urgent'
                ? 'bg-red-100 text-red-600 border border-red-200'
                : 'bg-emerald-100 text-emerald-700 border border-emerald-200'
            }`}>
              {order.adhocDetails.urgency === 'urgent' ? '🔴 Urgent' : '🟢 Normal'}
            </span>
          </div>
          <div className="p-5">
            {/* Non-price fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
              {[
                { label: 'Item Name',   value: order.adhocDetails.itemName },
                { label: 'Quantity',    value: `${order.adhocDetails.quantity} ${order.adhocDetails.unit}` },
                { label: 'Urgency',     value: order.adhocDetails.urgency === 'urgent' ? 'Urgent' : 'Normal' },
                { label: 'Requested By', value: order.placedBy ? `${order.placedBy.firstName} ${order.placedBy.lastName}` : '—' },
              ].map(f => (
                <div key={f.label} className="bg-gray-50 rounded-xl p-3.5">
                  <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest mb-1">{f.label}</p>
                  <p className="text-sm font-semibold text-gray-900">{f.value}</p>
                </div>
              ))}
            </div>

            {/* Quoted price — shown prominently when set */}
            {order.adhocDetails.quotedPrice ? (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 mb-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center flex-shrink-0">
                  <Hash className="w-5 h-5 text-emerald-600" />
                </div>
                <div className="flex-1">
                  <p className="text-xs font-semibold text-emerald-600 uppercase tracking-wide">Final Quoted Price (set by you)</p>
                  <p className="text-xl font-extrabold text-emerald-700">
                    {formatCurrency(order.adhocDetails.quotedPrice)} / {order.adhocDetails.unit}
                  </p>
                  <p className="text-sm text-emerald-600 mt-0.5">
                    HSN: {order.adhocDetails.hsnCode} ({order.adhocDetails.hsnDescription}) | GST ({order.adhocDetails.gstPercentage}%): {formatCurrency(order.adhocDetails.gstAmount || 0)} | Grand Total: {formatCurrency(order.adhocDetails.grandTotalWithGst || 0)}
                  </p>
                  {order.adhocDetails.quoteApprovalStatus && (
                    <span className={`inline-block mt-1 text-xs font-bold px-2 py-0.5 rounded-full ${
                      order.adhocDetails.quoteApprovalStatus === 'approved' ? 'bg-emerald-100 text-emerald-700' :
                      order.adhocDetails.quoteApprovalStatus === 'rejected' ? 'bg-red-100 text-red-600' :
                      'bg-amber-100 text-amber-700'
                    }`}>
                      Quote {order.adhocDetails.quoteApprovalStatus}
                    </span>
                  )}
                  {order.adhocDetails.quoteRejectionReason && (
                    <p className="text-xs text-red-500 mt-1">Rejection reason: {order.adhocDetails.quoteRejectionReason}</p>
                  )}
                </div>
              </div>
            ) : null}

            {/* Quote price input — show when approved or quote_rejected */}
            {(order.status === 'approved' || order.status === 'quote_rejected') && order.adhocDetails?.quoteApprovalStatus !== 'approved' && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-4">
                <p className="text-xs font-semibold text-amber-700 uppercase tracking-wide mb-2">
                  {order.status === 'quote_rejected' ? 'Revise & Resubmit Quote' : 'Set Final Quoted Price'}
                </p>
                <p className="text-xs text-amber-600 mb-3">
                  {order.status === 'quote_rejected'
                    ? 'Central admin rejected the previous quote. Please revise and resubmit.'
                    : 'Enter price per unit and select an HSN code. GST will be auto-applied.'}
                </p>
                <div className="space-y-3">
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-gray-500">₹</span>
                    <input type="number" min="0.01" step="0.01" value={quotePriceInput}
                      onChange={e => { setQuotePriceInput(e.target.value); setQuotePriceError('') }}
                      placeholder="0.00 per unit"
                      className="w-full pl-7 pr-4 py-2.5 border border-amber-300 bg-white rounded-xl text-sm focus:ring-2 focus:ring-amber-400 outline-none" />
                  </div>
                  <div className="relative">
                    <input value={hsnInput} onChange={e => handleHsnSearch(e.target.value)}
                      placeholder="Type HSN code or item keyword…"
                      className="w-full px-4 py-2.5 border border-amber-300 bg-white rounded-xl text-sm focus:ring-2 focus:ring-amber-400 outline-none" />
                    {hsnLoading && <div className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />}
                    {hsnResults.length > 0 && (
                      <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-xl shadow-lg max-h-48 overflow-y-auto">
                        {hsnResults.map((h: any) => (
                          <button key={h.hsnCode} onClick={() => selectHsn(h)}
                            className="w-full text-left px-4 py-2.5 hover:bg-amber-50 text-sm border-b border-gray-50 last:border-0">
                            <span className="font-mono font-semibold">{h.hsnCode}</span> — {h.description} <span className="text-amber-600">({h.gstRate}%)</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  {hsnResolved && (
                    <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 text-sm">
                      <p className="text-emerald-700 font-semibold">✅ HSN {hsnResolved.hsnCode} — {hsnResolved.description}</p>
                      <p className="text-emerald-600 text-xs">GST Rate: {hsnResolved.gstRate}%</p>
                    </div>
                  )}
                  {hsnInput.length >= 2 && !hsnResolved && !hsnLoading && hsnResults.length === 0 && (
                    <p className="text-xs text-red-500">❌ HSN code not recognized. Try searching by item name.</p>
                  )}
                  {quotePriceError && <p className="text-xs text-red-500">{quotePriceError}</p>}
                  {hsnResolved && quotePriceInput && parseFloat(quotePriceInput) > 0 && (
                    <div className="bg-white border border-amber-200 rounded-lg p-3 space-y-1">
                      <div className="flex justify-between text-xs text-gray-600">
                        <span>Subtotal ({order.adhocDetails.quantity} × ₹{parseFloat(quotePriceInput).toLocaleString('en-IN')})</span>
                        <span className="font-medium">{formatCurrency(parseFloat(quotePriceInput) * order.adhocDetails.quantity)}</span>
                      </div>
                      <div className="flex justify-between text-xs text-gray-600">
                        <span>GST ({hsnResolved.gstRate}%)</span>
                        <span className="font-medium">{formatCurrency(parseFloat(quotePriceInput) * order.adhocDetails.quantity * hsnResolved.gstRate / 100)}</span>
                      </div>
                      <div className="flex justify-between text-sm font-bold text-gray-900 border-t border-amber-100 pt-1">
                        <span>Grand Total</span>
                        <span className="text-amber-700">{formatCurrency(parseFloat(quotePriceInput) * order.adhocDetails.quantity * (1 + hsnResolved.gstRate / 100))}</span>
                      </div>
                    </div>
                  )}
                  <button onClick={handleQuotePrice} disabled={quotingPrice || !hsnResolved}
                    className="w-full px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-sm font-semibold transition-colors disabled:opacity-50">
                    {quotingPrice ? 'Submitting…' : order.status === 'quote_rejected' ? 'Resubmit Quote' : 'Submit Quote'}
                  </button>
                </div>
              </div>
            )}

            {/* Target price from central_admin */}
            {order.adhocDetails.targetPrice && (
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-3.5 mb-4">
                <p className="text-[10px] font-semibold text-blue-500 uppercase tracking-widest mb-1">Target Price (Central Admin’s Budget Expectation)</p>
                <p className="text-sm font-semibold text-blue-700">
                  {formatCurrency(order.adhocDetails.targetPrice)} / {order.adhocDetails.unit}
                  <span className="text-xs font-normal text-blue-500 ml-2">
                    (Total: {formatCurrency(order.adhocDetails.targetPrice * order.adhocDetails.quantity)})
                  </span>
                </p>
              </div>
            )}

            <div className="bg-gray-50 rounded-xl p-3.5 mb-3">
              <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest mb-1">Description</p>
              <p className="text-sm text-gray-700">{order.adhocDetails.itemDescription}</p>
            </div>
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5">
              <p className="text-[10px] font-semibold text-amber-600 uppercase tracking-widest mb-1">Justification</p>
              <p className="text-sm text-gray-700">{order.adhocDetails.justification}</p>
            </div>

            {/* Reference Image */}
            {order.adhocDetails.referenceImageUrl && (
              <div className="mt-1">
                <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest mb-2">Reference Image</p>
                <img
                  src={order.adhocDetails.referenceImageUrl}
                  alt="Reference"
                  className="w-full max-h-72 object-contain rounded-xl border border-gray-200 bg-gray-50"
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── ORDER ITEMS (catalogue only) ── */}
      {!isAdhoc && (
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
      )}

      {/* Totals summary for ad-hoc */}
      {isAdhoc && (
        <div className="card p-5 flex justify-end">
          <div className="w-64">
            {order.adhocDetails?.quotedPrice ? (
              <>
                <div className="flex justify-between text-sm text-gray-600 mb-1">
                  <span>Quoted Price / Unit</span>
                  <span className="font-medium">{formatCurrency(order.adhocDetails.quotedPrice)}</span>
                </div>
                <div className="flex justify-between text-sm text-gray-600 mb-1">
                  <span>Quantity</span>
                  <span className="font-medium">{order.adhocDetails.quantity} {order.adhocDetails.unit}</span>
                </div>
                <div className="flex justify-between text-sm text-gray-600 mb-1">
                  <span>Subtotal</span>
                  <span className="font-medium">{formatCurrency(order.adhocDetails.quotedPrice * order.adhocDetails.quantity)}</span>
                </div>
                {order.adhocDetails.gstPercentage != null && (
                  <div className="flex justify-between text-sm text-gray-600 mb-2">
                    <span>GST ({order.adhocDetails.gstPercentage}%)</span>
                    <span className="font-medium">{formatCurrency(order.adhocDetails.gstAmount || 0)}</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-bold text-gray-900 border-t border-gray-200 pt-3">
                  <span>Grand Total</span>
                  <span className="text-emerald-600">{formatCurrency(order.adhocDetails.grandTotalWithGst || order.adhocDetails.quotedPrice * order.adhocDetails.quantity)}</span>
                </div>
              </>
            ) : (
              <div className="flex justify-between text-base font-bold text-gray-900 border-t border-gray-200 pt-3">
                <span>Total</span>
                <span className="text-amber-500">Pending Quote</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── VENDOR REJECTION ALERT ── */}
      {order.vendorRejections && order.vendorRejections.length > 0 && (
        <div className="card overflow-hidden border border-red-200">
          <div className="px-5 py-4 border-b border-red-100 bg-red-50 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-500" />
            <h2 className="font-semibold text-red-700">Vendor Rejection(s)</h2>
          </div>
          <div className="p-5 space-y-3">
            {order.vendorRejections.map((rej: any, i: number) => (
              <div key={i} className="flex items-start gap-3 bg-red-50/50 border border-red-100 rounded-xl px-4 py-3">
                <XCircle className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-gray-900">{rej.vendorName} rejected this order</p>
                  <p className="text-xs text-gray-600 mt-0.5">Reason: {rej.reason}{rej.details ? ` — ${rej.details}` : ''}</p>
                  {rej.rejectedAt && <p className="text-xs text-gray-400 mt-1">{new Date(rej.rejectedAt).toLocaleString('en-IN')}</p>}
                </div>
              </div>
            ))}
            {order.routingStatus === 'pending' && (
              <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 font-medium">
                ⚠️ Please re-assign a vendor below for this order.
              </p>
            )}
          </div>
        </div>
      )}

      {/* ── VENDOR ASSIGNMENT PANEL ── */}
      {!isAdhoc && (order.approvalStatus === 'pending' || order.routingStatus === 'pending') && !(order.childOrderIds && order.childOrderIds.length > 0) && (
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-gray-400" />
              <h2 className="font-semibold text-gray-900">Assign Vendor</h2>
            </div>
            {!vendorConfirmed && (
              <button
                onClick={handleAutoAssign}
                disabled={assigning || vendorLoading}
                className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-primary-600 hover:bg-primary-700 text-white transition-colors disabled:opacity-50"
              >
                <Zap className="w-3.5 h-3.5" />
                {assigning ? 'Assigning…' : 'Auto-Assign Best Vendor'}
              </button>
            )}
          </div>

          <div className="p-5">
            {assignSuccess && (
              <div className="mb-4 bg-emerald-50 border border-emerald-200 text-emerald-700 px-3 py-2 rounded text-sm">{assignSuccess}</div>
            )}
            {assignError && (
              <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded text-sm">{assignError}</div>
            )}

            {/* Vendor already assigned — show name only */}
            {vendorConfirmed ? (
              <div className="space-y-3">
                {order.vendors.map((v: any) => (
                  <div key={v._id} className="flex items-center gap-3 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3">
                    <div className="w-9 h-9 rounded-full bg-emerald-100 flex items-center justify-center">
                      <CheckCircle className="w-4 h-4 text-emerald-600" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-gray-900">{v.vendorName}</p>
                      <p className="text-xs text-gray-500">{v.assignedItems?.length || 0} item(s) assigned • Status: {v.status}</p>
                    </div>
                    <span className="text-xs font-bold text-emerald-700 bg-emerald-100 px-2 py-1 rounded-full">Confirmed</span>
                  </div>
                ))}
              </div>
            ) : vendorLoading ? (
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <div className="w-4 h-4 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
                Loading eligible vendors…
              </div>
            ) : eligibleVendors.length === 0 ? (
              <p className="text-sm text-gray-400 italic">No eligible vendors found for this order's products and location.</p>
            ) : (
              <div className="space-y-3">
                {order.items.map((item: any) => {
                  const itemId = item._id?.toString()
                  const productName = item.name || item.productId?.name || 'Product'
                  const itemVendors = eligibleVendors.length > 0 ? eligibleVendors : []
                  return (
                    <div key={itemId} className="flex items-center gap-3 bg-gray-50 rounded-xl px-4 py-3">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-gray-900 truncate">{productName}</p>
                        {item.sku && <p className="text-xs text-gray-400">SKU: {item.sku}</p>}
                        <p className="text-xs text-gray-500">Qty: {item.quantity}</p>
                      </div>
                      <div className="relative min-w-[200px]">
                        <select
                          value={vendorAssignments[itemId] || ''}
                          onChange={e => setVendorAssignments(prev => ({ ...prev, [itemId]: e.target.value }))}
                          className="w-full appearance-none border border-gray-200 rounded-lg px-3 py-2 pr-8 text-sm bg-white focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                        >
                          {itemVendors.map((v: any) => (
                            <option key={v.vendorId} value={v.vendorId}>
                              {v.companyName} — Score: {v.scores?.total ?? '—'}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="w-3.5 h-3.5 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>
                  )
                })}

                <div className="pt-2">
                  <button
                    onClick={handleConfirmAssignment}
                    disabled={assigning || Object.values(vendorAssignments).every(v => !v)}
                    className="btn-primary text-sm disabled:opacity-50"
                  >
                    {assigning ? 'Saving…' : 'Confirm Vendor Assignment'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── CHILD ORDERS (split order) ── */}
      {order.childOrderIds && order.childOrderIds.length > 0 && (
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-2">
            <Package className="w-4 h-4 text-gray-400" />
            <h2 className="font-semibold text-gray-900">Split Orders</h2>
            <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full ml-1">{order.childOrderIds.length} vendor(s)</span>
          </div>
          <div className="p-5 space-y-3">
            {order.childOrderIds.map((child: any) => {
              const childCfg = STATUS_CONFIG[child.status] || STATUS_CONFIG['pending']
              const ChildIcon = childCfg.icon
              return (
                <div key={child._id} className="flex items-center gap-4 bg-gray-50 rounded-xl px-4 py-3 hover:bg-gray-100 transition-colors cursor-pointer" onClick={() => navigate(`/orders/${child._id}`)}>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900">{child.orderNumber}</p>
                    <p className="text-xs text-gray-500">Vendor: {child.assignedVendorName} • {child.items?.length || 0} item(s)</p>
                  </div>
                  <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${childCfg.classes}`}>
                    <ChildIcon style={{ width: '10px', height: '10px' }} />
                    {childCfg.label}
                  </span>
                  <span className="text-sm font-bold text-gray-900">{formatCurrency(child.totals?.grandTotal || 0)}</span>
                  <ChevronRight className="w-4 h-4 text-gray-400" />
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* ── PARENT ORDER LINK ── */}
      {order.parentOrderId && (
        <div className="card p-4 flex items-center gap-3 cursor-pointer hover:bg-gray-50" onClick={() => navigate(`/orders/${order.parentOrderId._id}`)}>
          <ArrowLeft className="w-4 h-4 text-gray-400" />
          <span className="text-sm text-gray-600">This is a child order split from</span>
          <span className="text-sm font-semibold text-primary-600">{order.parentOrderId.orderNumber}</span>
          {order.assignedVendorName && (
            <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full ml-auto">Vendor: {order.assignedVendorName}</span>
          )}
        </div>
      )}

      {/* ── STATUS MANAGEMENT ── */}
      {!isTerminal && order.status !== 'delivered' && order.status !== 'pending_quote_approval' && (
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

      {/* ── DELIVERY CHALLAN CARD ── */}
      {['shipped', 'delivered'].includes(order.status) && (
        <div className={`card p-5 border ${ challan ? 'border-indigo-200' : 'border-amber-200' }`}>
          <div className="flex items-center gap-3 mb-4">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${ challan ? 'bg-indigo-50' : 'bg-amber-50' }`}>
              <Truck className={`w-4 h-4 ${ challan ? 'text-indigo-600' : 'text-amber-500' }`} />
            </div>
            <div className="flex-1">
              <h2 className="font-semibold text-gray-900">Delivery Challan</h2>
              <p className="text-xs text-gray-400">
                {challan
                  ? `Generated on ${new Date(challan.challanDate).toLocaleDateString('en-IN')}`
                  : 'No challan generated yet for this order'}
              </p>
            </div>
            {challan && (
              <span className="font-mono font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-3 py-1 rounded-full text-sm">
                {challan.challanNumber}
              </span>
            )}
          </div>
          <div className="flex gap-3">
            {challan ? (
              <>
                <button
                  onClick={() => navigate(`/challans/${challan._id}`)}
                  className="btn-primary flex items-center gap-2 text-sm"
                >
                  <FileText className="w-4 h-4" /> View Challan
                </button>
                <button
                  onClick={() => { navigate(`/challans/${challan._id}`); setTimeout(() => window.print(), 800); }}
                  className="btn-secondary flex items-center gap-2 text-sm"
                >
                  🖨 Print Challan
                </button>
              </>
            ) : (
              <button
                onClick={handleGenerateChallan}
                disabled={generatingChallan}
                className="btn-primary flex items-center gap-2 text-sm disabled:opacity-50"
              >
                <FileText className="w-4 h-4" />
                {generatingChallan ? 'Generating…' : 'Generate Delivery Challan'}
              </button>
            )}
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
          <input ref={fileInputRef} type="file" accept="image/jpeg,image/jpg,image/png" onChange={handleImageSelect} className="hidden" id="delivery-proof-input" />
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
            <p className="text-gray-500 text-sm mb-1">Please provide a reason for rejecting <span className="font-semibold text-gray-700">{order.orderNumber}</span>.</p>
            {isAdhoc && (
              <p className="text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mb-3">
                This is an ad-hoc request — a rejection reason is mandatory.
              </p>
            )}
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
            <h3 className="text-lg font-bold text-gray-900 mb-4">Outbound Invoice</h3>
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
