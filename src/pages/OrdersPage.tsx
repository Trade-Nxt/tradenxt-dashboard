import { useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { Download, Check, X, ClipboardList, Building2, User, Package, Zap, ChevronDown, ChevronUp, Loader2 } from 'lucide-react'
import { ordersApi, routingApi } from '@/services/api'
import { Order } from '@/types'
import { formatCurrency } from '@/lib/utils'

interface EligibleVendor {
  vendorId: string
  vendorName: string
  score: number
  price?: number
}

interface VendorState {
  loading: boolean
  vendors: EligibleVendor[]
  expanded: boolean
  assigning: boolean
  assigned: boolean
  assignedVendor?: string
  itemAssignments: Record<string, string> // itemId -> vendorId
}

export default function OrdersPage() {
  const navigate = useNavigate()
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [pages, setPages] = useState(0)
  const [showApproveDialog, setShowApproveDialog] = useState(false)
  const [showRejectDialog, setShowRejectDialog] = useState(false)
  const [selectedOrderId, setSelectedOrderId] = useState('')
  const [rejectionReason, setRejectionReason] = useState('')
  const [vendorStates, setVendorStates] = useState<Record<string, VendorState>>({})

  const fetchOrders = async () => {
    try {
      setLoading(true)
      const response = await ordersApi.getAll({ 
        page, limit: 10, 
        status: status === 'pending' ? 'pending_approval' : status || undefined
      })
      if (response.data) {
        setOrders(response.data.orders || [])
        setTotal(response.data.pagination?.total || 0)
        setPages(response.data.pagination?.pages || 0)
      }
    } catch (error) {
      console.error('Failed to fetch orders:', error)
    } finally { setLoading(false) }
  }

  useEffect(() => { fetchOrders() }, [page, status])

  const getStatusBadge = (s: string) => {
    const map: Record<string, string> = {
      pending_approval: 'bg-amber-100 text-amber-800 border-amber-200',
      pending: 'bg-amber-100 text-amber-800 border-amber-200',
      approved: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      acknowledged: 'bg-purple-100 text-purple-800 border-purple-200',
      processing: 'bg-blue-100 text-blue-800 border-blue-200',
      shipped: 'bg-indigo-100 text-indigo-800 border-indigo-200',
      delivered: 'bg-green-100 text-green-800 border-green-200',
      rejected: 'bg-red-100 text-red-800 border-red-200',
      cancelled: 'bg-gray-100 text-gray-600 border-gray-200',
    }
    return map[s] || 'bg-gray-100 text-gray-600 border-gray-200'
  }

  const getStatusLabel = (s: string) => {
    if (s === 'pending_approval') return 'Pending Approval'
    if (s === 'acknowledged') return 'Acknowledged'
    return s.charAt(0).toUpperCase() + s.slice(1)
  }

  const getDisplayStatus = (order: Order) => {
    if (order.status === 'approved' && (order as any).vendorOrderStatuses?.some((s: string) => ['acknowledged', 'accepted', 'packing', 'dispatched', 'delivered'].includes(s))) {
      return 'acknowledged'
    }
    return order.status
  }

  // Vendor assignment
  const toggleVendorPanel = async (orderId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    const current = vendorStates[orderId]
    if (current?.expanded) {
      setVendorStates(p => ({ ...p, [orderId]: { ...p[orderId], expanded: false } }))
      return
    }
    // Load eligible vendors
    setVendorStates(p => ({ ...p, [orderId]: { loading: true, vendors: [], expanded: true, assigning: false, assigned: !!p[orderId]?.assigned, assignedVendor: p[orderId]?.assignedVendor, itemAssignments: p[orderId]?.itemAssignments || {} } }))
    try {
      const res = await routingApi.getEligibleVendors(orderId)
      const raw = res.data?.data || res.data?.vendors || res.data?.eligibleVendors || []
      const vendors = raw.map((v: any) => ({
        vendorId: v.vendorId,
        vendorName: v.companyName || v.vendorName,
        score: v.priorityScore ?? v.scores?.total ?? v.score ?? 0,
        price: v.price
      }))
      // Auto-select first vendor for all items if not already set
      const order = orders.find(o => o._id === orderId)
      const defaults: Record<string, string> = {}
      if (vendors.length > 0 && order) {
        for (const item of order.items) {
          const itemId = (item as any)._id || (item as any).productId
          if (itemId) defaults[itemId] = vendors[0].vendorId
        }
      }
      setVendorStates(p => ({ ...p, [orderId]: { ...p[orderId], loading: false, vendors, itemAssignments: { ...defaults, ...p[orderId]?.itemAssignments } } }))
    } catch {
      setVendorStates(p => ({ ...p, [orderId]: { ...p[orderId], loading: false, vendors: [] } }))
    }
  }

  const handleAutoAssign = async (orderId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    setVendorStates(p => ({ ...p, [orderId]: { ...p[orderId], assigning: true } }))
    try {
      const res = await routingApi.autoAssign(orderId)
      const vendorName = res.data?.data?.[0]?.vendorName || res.data?.vendorName || 'Vendor'
      setVendorStates(p => ({ ...p, [orderId]: { ...p[orderId], assigning: false, assigned: true, assignedVendor: vendorName, expanded: false } }))
      // Update order in local state
      setOrders(prev => prev.map(o => o._id === orderId ? { ...o, vendors: [{ _id: '', vendorId: '', vendorName, assignedItems: [], status: 'assigned' }] } : o))
    } catch (err: any) {
      alert(err.response?.data?.error || err.response?.data?.message || 'Auto-assign failed')
      setVendorStates(p => ({ ...p, [orderId]: { ...p[orderId], assigning: false } }))
    }
  }

  const handleManualAssign = async (orderId: string, vendorId: string, vendorName: string, e: React.MouseEvent) => {
    e.stopPropagation()
    setVendorStates(p => ({ ...p, [orderId]: { ...p[orderId], assigning: true } }))
    try {
      await routingApi.manualAssign(orderId, vendorId)
      setVendorStates(p => ({ ...p, [orderId]: { ...p[orderId], assigning: false, assigned: true, assignedVendor: vendorName, expanded: false } }))
      setOrders(prev => prev.map(o => o._id === orderId ? { ...o, vendors: [{ _id: '', vendorId, vendorName, assignedItems: [], status: 'assigned' }] } : o))
    } catch (err: any) {
      alert(err.response?.data?.error || err.response?.data?.message || 'Manual assign failed')
      setVendorStates(p => ({ ...p, [orderId]: { ...p[orderId], assigning: false } }))
    }
  }

  const setItemVendor = (orderId: string, itemId: string, vendorId: string) => {
    setVendorStates(p => ({
      ...p,
      [orderId]: { ...p[orderId], itemAssignments: { ...p[orderId]?.itemAssignments, [itemId]: vendorId } }
    }))
  }

  const handleConfirmItemAssignment = async (orderId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    const vs = vendorStates[orderId]
    if (!vs) return
    const entries = Object.entries(vs.itemAssignments).filter(([, v]) => v)
    if (entries.length === 0) { alert('Select a vendor for at least one item'); return }
    setVendorStates(p => ({ ...p, [orderId]: { ...p[orderId], assigning: true } }))
    try {
      // Group items by vendor
      const grouped: Record<string, string[]> = {}
      for (const [itemId, vendorId] of entries) {
        if (!grouped[vendorId]) grouped[vendorId] = []
        grouped[vendorId].push(itemId)
      }
      const assignments = Object.entries(grouped).map(([vendorId, itemIds]) => ({ vendorId, itemIds }))
      if (assignments.length === 1) {
        await routingApi.manualAssign(orderId, assignments[0].vendorId, assignments[0].itemIds)
      } else {
        await routingApi.splitOrder(orderId, assignments)
      }
      const vendorName = vs.vendors.find(v => v.vendorId === assignments[0].vendorId)?.vendorName || 'Vendor'
      setVendorStates(p => ({ ...p, [orderId]: { ...p[orderId], assigning: false, assigned: true, assignedVendor: assignments.length === 1 ? vendorName : `${assignments.length} vendors`, expanded: false } }))
      setOrders(prev => prev.map(o => o._id === orderId ? { ...o, vendors: assignments.map(a => ({ _id: '', vendorId: a.vendorId, vendorName: vs.vendors.find(v => v.vendorId === a.vendorId)?.vendorName || '', assignedItems: a.itemIds, status: 'assigned' })) } : o))
    } catch (err: any) {
      alert(err.response?.data?.error || err.response?.data?.message || 'Assignment failed')
      setVendorStates(p => ({ ...p, [orderId]: { ...p[orderId], assigning: false } }))
    }
  }

  const isVendorAssigned = (order: Order) => {
    return (order.vendors && order.vendors.length > 0) || vendorStates[order._id]?.assigned
  }

  const getAssignedVendorName = (order: Order) => {
    if (vendorStates[order._id]?.assignedVendor) return vendorStates[order._id].assignedVendor
    if (order.vendors && order.vendors.length > 0) return order.vendors[0].vendorName
    return null
  }

  // Approve/Reject
  const handleApproveOrder = (orderId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    setSelectedOrderId(orderId)
    setShowApproveDialog(true)
  }

  const handleRejectOrder = (orderId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    setSelectedOrderId(orderId)
    setShowRejectDialog(true)
  }

  const confirmApproval = async () => {
    try {
      await ordersApi.approve(selectedOrderId, 'Approved from dashboard')
      setShowApproveDialog(false)
      fetchOrders()
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to approve order')
    }
  }

  const confirmRejection = async () => {
    if (!rejectionReason.trim()) return
    try {
      await ordersApi.reject(selectedOrderId, rejectionReason)
      setShowRejectDialog(false)
      setRejectionReason('')
      fetchOrders()
    } catch (error) { console.error('Failed to reject order:', error) }
  }

  const exportOrders = () => {
    if (orders.length === 0) { alert('No orders to export'); return }
    const csvHeaders = 'Order Number,Type,Customer,Branch,Placed By,Role,Items,Total,Status,Date\n'
    const csvData = orders.map(order => {
      const customer = (order.customerId as any)?.companyName || 'N/A'
      const branch = (order.branchId as any)?.branchName || 'Headquarters'
      const placedBy = order.placedBy ? `${order.placedBy.firstName} ${order.placedBy.lastName}` : 'N/A'
      const role = order.placedBy?.role || ''
      const type = order.orderType === 'adhoc' ? 'Ad-Hoc' : 'Catalogue'
      const items = order.orderType === 'adhoc' ? order.adhocDetails?.itemName || 'Ad-Hoc Item' : `${order.items.length} items`
      const total = formatCurrency(order.totals?.grandTotal || 0)
      const date = new Date(order.createdAt).toLocaleDateString()
      return `"${order.orderNumber}","${type}","${customer}","${branch}","${placedBy}","${role}","${items}","${total}","${order.status}","${date}"`
    }).join('\n')
    const blob = new Blob([csvHeaders + csvData], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `orders-${new Date().toISOString().split('T')[0]}.csv`
    link.click()
    window.URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Orders</h1>
          <p className="text-gray-600">Manage customer orders and fulfillment</p>
        </div>
        <button onClick={exportOrders} className="btn-secondary flex items-center gap-2">
          <Download className="h-4 w-4" /> Export Orders
        </button>
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="flex gap-4">
          <select
            value={status}
            onChange={(e) => { setStatus(e.target.value); setPage(1) }}
            className="w-48 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
          >
            <option value="">All Status</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="processing">Processing</option>
            <option value="shipped">Shipped</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {/* Orders List */}
      <div className="space-y-3">
        {loading ? (
          <div className="card p-8 flex justify-center">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-600"></div>
          </div>
        ) : orders.length === 0 ? (
          <div className="card p-8 text-center text-gray-500">No orders found</div>
        ) : (
          orders.map((order) => {
            const isPending = order.status === 'pending_approval' || order.approvalStatus === 'pending'
            const isAdhoc = order.orderType === 'adhoc'
            const placerName = order.placedBy ? `${order.placedBy.firstName} ${order.placedBy.lastName}` : '—'
            const placerRole = order.placedBy?.role || order.placedBy?.userType || ''
            const branchName = (order.branchId as any)?.branchName || null
            const companyName = (order.customerId as any)?.companyName || 'N/A'
            const vendorAssigned = isVendorAssigned(order)
            const assignedVendor = getAssignedVendorName(order)
            const vs = vendorStates[order._id]

            return (
              <div
                key={order._id}
                onClick={() => navigate(`/orders/${order._id}`)}
                className="card p-0 overflow-hidden cursor-pointer hover:shadow-md hover:border-gray-300 transition-all duration-150 border border-gray-200"
              >
                {/* Row 1: Main info */}
                <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center gap-3">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="w-9 h-9 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0">
                      {isAdhoc ? <ClipboardList className="w-4 h-4 text-amber-600" /> : <Package className="w-4 h-4 text-gray-500" />}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-gray-900">{order.orderNumber}</span>
                        {isAdhoc && <span className="text-[10px] font-bold bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded border border-amber-200">AD-HOC</span>}
                        <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${getStatusBadge(getDisplayStatus(order))}`}>{getStatusLabel(getDisplayStatus(order))}</span>
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {isAdhoc ? (order.adhocDetails?.itemName || 'Ad-Hoc Request') : `${order.items.length} item${order.items.length !== 1 ? 's' : ''}`}
                        {' · '}{new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </p>
                    </div>
                  </div>

                  {/* Amount */}
                  <div className="sm:w-28 flex-shrink-0">
                    <p className="text-sm font-bold text-gray-900">{formatCurrency(order.totals?.grandTotal || 0)}</p>
                    <p className="text-[10px] text-gray-400">Total</p>
                  </div>

                  {/* Vendor + Actions for pending */}
                  {isPending && !isAdhoc && (
                    <div className="flex items-center gap-2 flex-shrink-0" onClick={e => e.stopPropagation()}>
                      {vendorAssigned ? (
                        <span className="text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-1 rounded-lg flex items-center gap-1">
                          <Check className="w-3 h-3" />{assignedVendor}
                        </span>
                      ) : (
                        <button
                          onClick={(e) => toggleVendorPanel(order._id, e)}
                          className="text-[11px] font-semibold px-2.5 py-1.5 rounded-lg bg-orange-50 text-orange-700 border border-orange-200 hover:bg-orange-100 transition-colors flex items-center gap-1"
                        >
                          <Zap className="w-3 h-3" />Assign Vendor
                          {vs?.expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                        </button>
                      )}
                      <button
                        onClick={(e) => handleApproveOrder(order._id, e)}
                        disabled={!vendorAssigned}
                        className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                        title={!vendorAssigned ? 'Assign a vendor first' : 'Approve'}
                      >
                        <Check className="w-3.5 h-3.5 inline mr-0.5" />Approve
                      </button>
                      <button
                        onClick={(e) => handleRejectOrder(order._id, e)}
                        className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-red-50 text-red-600 hover:bg-red-100 border border-red-200 transition-colors"
                      >
                        <X className="w-3.5 h-3.5 inline mr-0.5" />Reject
                      </button>
                    </div>
                  )}

                  {/* Actions for adhoc pending */}
                  {isPending && isAdhoc && (
                    <div className="flex items-center gap-2 flex-shrink-0" onClick={e => e.stopPropagation()}>
                      <button
                        onClick={(e) => handleApproveOrder(order._id, e)}
                        className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 transition-colors"
                      >
                        <Check className="w-3.5 h-3.5 inline mr-0.5" />Approve
                      </button>
                      <button
                        onClick={(e) => handleRejectOrder(order._id, e)}
                        className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-red-50 text-red-600 hover:bg-red-100 border border-red-200 transition-colors"
                      >
                        <X className="w-3.5 h-3.5 inline mr-0.5" />Reject
                      </button>
                    </div>
                  )}
                </div>

                {/* Vendor assignment panel (expandable) */}
                {vs?.expanded && (
                  <div className="px-5 py-3 bg-orange-50/50 border-t border-orange-100" onClick={e => e.stopPropagation()}>
                    <div className="flex items-center gap-3 mb-3">
                      <button
                        onClick={(e) => handleAutoAssign(order._id, e)}
                        disabled={vs.assigning}
                        className="text-[11px] font-semibold px-3 py-1.5 rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 transition-colors flex items-center gap-1"
                      >
                        {vs.assigning ? <Loader2 className="w-3 h-3 animate-spin" /> : <Zap className="w-3 h-3" />}
                        Auto-Assign Best Vendor
                      </button>
                      <span className="text-[10px] text-gray-400">or assign per item:</span>
                    </div>
                    {vs.loading ? (
                      <div className="flex items-center gap-2 py-2 text-xs text-gray-500">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" /> Loading eligible vendors...
                      </div>
                    ) : vs.vendors.length === 0 ? (
                      <p className="text-xs text-gray-500 py-1">No eligible vendors found for this order.</p>
                    ) : (
                      <div className="space-y-2">
                        {order.items.map((item: any) => {
                          const itemId = item._id || item.productId
                          const itemName = item.name || item.productId?.name || 'Product'
                          return (
                            <div key={itemId} className="flex items-center gap-3 bg-white rounded-lg px-3 py-2 border border-gray-100">
                              <div className="flex-1 min-w-0">
                                <p className="text-[11px] font-semibold text-gray-800 truncate">{itemName}</p>
                                <p className="text-[10px] text-gray-400">Qty: {item.quantity}</p>
                              </div>
                              <div className="relative min-w-[180px]">
                                <select
                                  value={vs.itemAssignments?.[itemId] || ''}
                                  onChange={e => setItemVendor(order._id, itemId, e.target.value)}
                                  className="w-full appearance-none border border-gray-200 rounded-lg px-2.5 py-1.5 pr-7 text-[11px] bg-white focus:ring-2 focus:ring-blue-400 focus:border-blue-400"
                                >
                                  {vs.vendors.map((v: EligibleVendor) => (
                                    <option key={v.vendorId} value={v.vendorId}>
                                      {v.vendorName} — Score: {Math.round(v.score)}
                                    </option>
                                  ))}
                                </select>
                                <ChevronDown className="w-3 h-3 text-gray-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                              </div>
                            </div>
                          )
                        })}
                        <button
                          onClick={(e) => handleConfirmItemAssignment(order._id, e)}
                          disabled={vs.assigning}
                          className="text-[11px] font-semibold px-3 py-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 transition-colors flex items-center gap-1 mt-1"
                        >
                          {vs.assigning ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />}
                          Confirm Assignment
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Row 2: Meta info */}
                <div className="px-5 py-2.5 bg-gray-50 border-t border-gray-100 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-gray-500">
                  <span className="flex items-center gap-1.5">
                    <Building2 className="w-3 h-3" />
                    <span className="font-medium text-gray-700">{companyName}</span>
                    {branchName ? (
                      <span className="text-[10px] bg-violet-100 text-violet-700 px-1.5 py-0.5 rounded font-semibold border border-violet-200">{branchName}</span>
                    ) : (
                      <span className="text-[10px] bg-sky-100 text-sky-700 px-1.5 py-0.5 rounded font-semibold border border-sky-200">HQ</span>
                    )}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <User className="w-3 h-3" />
                    <span className="font-medium text-gray-700">{placerName}</span>
                    {placerRole && (
                      <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${
                        placerRole === 'branch_admin' ? 'bg-purple-50 text-purple-700 border-purple-200' : 'bg-blue-50 text-blue-700 border-blue-200'
                      }`}>
                        {placerRole === 'branch_admin' ? 'Branch Admin' : 'Central Admin'}
                      </span>
                    )}
                  </span>
                  {vendorAssigned && assignedVendor && !isPending && (
                    <span className="flex items-center gap-1 text-[11px]">
                      <span className="text-gray-400">Vendor:</span>
                      <span className="font-semibold text-emerald-700">{assignedVendor}</span>
                    </span>
                  )}
                </div>
              </div>
            )
          })
        )}
      </div>

      {/* Pagination */}
      {pages > 1 && (
        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-700">
            Showing {((page - 1) * 10) + 1} to {Math.min(page * 10, total)} of {total} results
          </div>
          <div className="flex gap-2">
            <button onClick={() => setPage(page - 1)} disabled={page === 1} className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed">Previous</button>
            <button onClick={() => setPage(page + 1)} disabled={page === pages} className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed">Next</button>
          </div>
        </div>
      )}

      {/* Approval Dialog */}
      {showApproveDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-96">
            <h3 className="text-lg font-semibold mb-4">Approve Order</h3>
            <p className="text-gray-600 mb-6">Are you sure you want to approve this order?</p>
            <div className="flex gap-3 justify-end">
              <button onClick={() => setShowApproveDialog(false)} className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50">Cancel</button>
              <button onClick={confirmApproval} className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700">Approve</button>
            </div>
          </div>
        </div>
      )}

      {/* Rejection Dialog */}
      {showRejectDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-96">
            <h3 className="text-lg font-semibold mb-4">Reject Order</h3>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">Rejection Reason *</label>
              <textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500"
                rows={3}
                placeholder="Please provide a reason for rejection..."
              />
            </div>
            <div className="flex gap-3 justify-end">
              <button onClick={() => { setShowRejectDialog(false); setRejectionReason('') }} className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50">Cancel</button>
              <button onClick={confirmRejection} disabled={!rejectionReason.trim()} className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed">Reject</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
