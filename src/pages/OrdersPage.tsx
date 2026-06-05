import { useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { Eye, Filter, Download, Check, X, ClipboardList } from 'lucide-react'
import { ordersApi } from '@/services/api'
import { Order } from '@/types'
import { formatCurrency, formatDateTime } from '@/lib/utils'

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

  const fetchOrders = async () => {
    try {
      setLoading(true)
      const response = await ordersApi.getAll({ 
        page, 
        limit: 10, 
        status: status === 'pending' ? 'pending_approval' : status || undefined
      })
      
      if (response.data) {
        setOrders(response.data.orders || [])
        setTotal(response.data.pagination?.total || 0)
        setPages(response.data.pagination?.pages || 0)
      }
    } catch (error) {
      console.error('Failed to fetch orders:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchOrders()
  }, [page, status])

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800'
      case 'approved': return 'bg-green-100 text-green-800'
      case 'rejected': return 'bg-red-100 text-red-800'
      case 'processing': return 'bg-blue-100 text-blue-800'
      case 'shipped': return 'bg-indigo-100 text-indigo-800'
      case 'delivered': return 'bg-green-100 text-green-800'
      case 'cancelled': return 'bg-gray-100 text-gray-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getApprovalStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800'
      case 'approved': return 'bg-green-100 text-green-800'
      case 'rejected': return 'bg-red-100 text-red-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const handleApproveOrder = async (orderId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    const order = orders.find(o => o._id === orderId)
    if (order && order.orderType !== 'adhoc' && (!order.vendors || order.vendors.length === 0)) {
      alert('Please assign a vendor before approving this order. Open the order detail page to assign.')
      return
    }
    setSelectedOrderId(orderId)
    setShowApproveDialog(true)
  }

  const handleRejectOrder = async (orderId: string, e: React.MouseEvent) => {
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
      const msg = error.response?.data?.error || 'Failed to approve order'
      alert(msg)
      console.error('Failed to approve order:', msg)
    }
  }

  const confirmRejection = async () => {
    if (!rejectionReason.trim()) {
      return
    }
    
    try {
      await ordersApi.reject(selectedOrderId, rejectionReason)
      setShowRejectDialog(false)
      setRejectionReason('')
      fetchOrders()
    } catch (error) {
      console.error('Failed to reject order:', error)
    }
  }

  const exportOrders = () => {
    if (orders.length === 0) {
      alert('No orders to export')
      return
    }

    const csvHeaders = 'Order Number,Type,Customer,Items,Total,Status,Approval Status,Date\n'
    const csvData = orders.map(order => {
      const customer = (order.customerId as any)?.companyName || 'N/A'
      const type = order.orderType === 'adhoc' ? 'Ad-Hoc' : 'Catalogue'
      const items = order.orderType === 'adhoc'
        ? order.adhocDetails?.itemName || 'Ad-Hoc Item'
        : `${order.items.length} items`
      const total = formatCurrency(order.totals?.grandTotal || 0)
      const date = new Date(order.createdAt).toLocaleDateString()
      return `"${order.orderNumber}","${type}","${customer}","${items}","${total}","${order.status}","${order.approvalStatus}","${date}"`
    }).join('\n')

    const csvContent = csvHeaders + csvData
    const blob = new Blob([csvContent], { type: 'text/csv' })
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
          <Download className="h-4 w-4" />
          Export Orders
        </button>
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="flex gap-4">
          <div className="w-48">
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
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
      </div>

      {/* Orders Table */}
      <div className="card">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Order Number
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Customer
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Items
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Total
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Approval
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Date
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-6 py-4 text-center">
                    <div className="flex justify-center">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-600"></div>
                    </div>
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-4 text-center text-gray-500">
                    No orders found
                  </td>
                </tr>
              ) : (
                orders.map((order) => (
                  <tr key={order._id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-gray-900">{order.orderNumber}</span>
                        {order.orderType === 'adhoc' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-700 border border-amber-200">
                            <ClipboardList className="w-3 h-3" />
                            Ad-Hoc
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {(order.customerId as any)?.companyName || 'N/A'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {order.orderType === 'adhoc'
                        ? <span className="text-amber-700 font-medium">{order.adhocDetails?.itemName || '—'}</span>
                        : `${order.items.length} items`
                      }
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {formatCurrency(order.totals?.grandTotal || 0)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(order.status)}`}>
                        {order.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getApprovalStatusColor(order.approvalStatus)}`}>
                        {order.approvalStatus}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatDateTime(order.createdAt)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex items-center justify-end gap-2">
                        {/* Show approval/rejection icons for pending orders */}
                        {(order.status === 'pending_approval' || order.approvalStatus === 'pending') && (
                          <>
                            <button 
                              onClick={(e) => handleApproveOrder(order._id, e)}
                              disabled={order.orderType !== 'adhoc' && (!order.vendors || order.vendors.length === 0)}
                              className="text-green-600 hover:text-green-900 p-1 disabled:opacity-30 disabled:cursor-not-allowed"
                              title={order.orderType !== 'adhoc' && (!order.vendors || order.vendors.length === 0) ? 'Assign a vendor first' : 'Approve Order'}
                            >
                              <Check className="h-4 w-4" />
                            </button>
                            <button 
                              onClick={(e) => handleRejectOrder(order._id, e)}
                              className="text-red-600 hover:text-red-900 p-1"
                              title="Reject Order"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </>
                        )}
                        <button 
                          onClick={() => navigate(`/orders/${order._id}`)}
                          className="text-primary-600 hover:text-primary-900 p-1"
                          title="View Order"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pages > 1 && (
          <div className="px-6 py-3 border-t border-gray-200 flex items-center justify-between">
            <div className="text-sm text-gray-700">
              Showing {((page - 1) * 10) + 1} to {Math.min(page * 10, total)} of {total} results
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setPage(page - 1)}
                disabled={page === 1}
                className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <button
                onClick={() => setPage(page + 1)}
                disabled={page === pages}
                className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Approval Dialog */}
      {showApproveDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-96">
            <h3 className="text-lg font-semibold mb-4">Approve Order</h3>
            <p className="text-gray-600 mb-6">Are you sure you want to approve this order?</p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setShowApproveDialog(false)}
                className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={confirmApproval}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
              >
                Approve
              </button>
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
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Rejection Reason *
              </label>
              <textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500"
                rows={3}
                placeholder="Please provide a reason for rejection..."
              />
            </div>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => {
                  setShowRejectDialog(false)
                  setRejectionReason('')
                }}
                className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={confirmRejection}
                disabled={!rejectionReason.trim()}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Reject
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}