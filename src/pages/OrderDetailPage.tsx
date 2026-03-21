import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle, XCircle, FileText, Download, Package, Truck, Clock, Camera, Upload, X } from 'lucide-react';
import { ordersApi } from '@/services/api';
import { invoiceService } from '@/services/invoiceService';
import { formatCurrency, formatDateTime } from '@/lib/utils';

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [order, setOrder] = useState<any>(null);
  const [invoice, setInvoice] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [invoiceData, setInvoiceData] = useState({
    paymentTerms: 'Net 30',
    notes: ''
  });
  const [generating, setGenerating] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploadingProof, setUploadingProof] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (id) {
      fetchOrder();
      checkInvoice();
    }
  }, [id]);

  const fetchOrder = async () => {
    try {
      const response = await ordersApi.getById(id!);
      setOrder(response.data.order);
    } catch (error) {
      console.error('Failed to fetch order:', error);
    } finally {
      setLoading(false);
    }
  };

  const checkInvoice = async () => {
    try {
      const response = await invoiceService.getInvoiceByOrderId(id!);
      setInvoice(response.invoice);
    } catch (error) {
      // Invoice doesn't exist yet
    }
  };

  const handleApprove = async () => {
    try {
      await ordersApi.approve(id!, 'Approved from order detail page');
      fetchOrder();
      alert('Order approved successfully');
    } catch (error) {
      console.error('Failed to approve order:', error);
      alert('Failed to approve order');
    }
  };

  const handleReject = async () => {
    const reason = prompt('Enter rejection reason:');
    if (!reason) return;

    try {
      await ordersApi.reject(id!, reason);
      fetchOrder();
      alert('Order rejected');
    } catch (error) {
      console.error('Failed to reject order:', error);
      alert('Failed to reject order');
    }
  };

  const handleGenerateInvoice = async () => {
    setGenerating(true);
    try {
      await invoiceService.generateInvoice(id!, invoiceData);
      setShowInvoiceModal(false);
      checkInvoice();
      alert('Invoice generated successfully');
    } catch (error: any) {
      console.error('Failed to generate invoice:', error);
      alert(error.response?.data?.error || 'Failed to generate invoice');
    } finally {
      setGenerating(false);
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    setUpdatingStatus(true);
    try {
      await ordersApi.updateStatus(id!, newStatus, `Status changed to ${newStatus}`);
      await fetchOrder();
    } catch (error: any) {
      console.error('Failed to update status:', error);
      alert(error.response?.data?.error || 'Failed to update order status');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        alert('Please select an image file');
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        alert('Image size must be less than 5MB');
        return;
      }
      setSelectedImage(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleUploadProof = async () => {
    if (!selectedImage) return;
    setUploadingProof(true);
    try {
      await ordersApi.uploadDeliveryProof(id!, selectedImage);
      setSelectedImage(null);
      setImagePreview(null);
      await fetchOrder();
    } catch (error: any) {
      console.error('Failed to upload delivery proof:', error);
      alert(error.response?.data?.error || 'Failed to upload delivery proof');
    } finally {
      setUploadingProof(false);
    }
  };

  const clearImageSelection = () => {
    setSelectedImage(null);
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="text-center py-20">
        <p className="text-gray-500">Order not found</p>
        <button onClick={() => navigate('/orders')} className="btn-primary mt-4">
          Back to Orders
        </button>
      </div>
    );
  }

  const canGenerateInvoice = (order.approvalStatus === 'approved' || order.approvalStatus === 'not_required') && !invoice;

  return (
    <div className="space-y-6">
      <button
        onClick={() => navigate('/orders')}
        className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Orders
      </button>

      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{order.orderNumber}</h1>
          <p className="text-gray-600">Order Details</p>
        </div>
        <div className="flex gap-2">
          {order.approvalStatus === 'pending' && (
            <>
              <button onClick={handleApprove} className="btn-primary flex items-center gap-2">
                <CheckCircle className="h-4 w-4" />
                Approve Order
              </button>
              <button onClick={handleReject} className="btn-secondary flex items-center gap-2">
                <XCircle className="h-4 w-4" />
                Reject Order
              </button>
            </>
          )}
          {canGenerateInvoice && (
            <button onClick={() => setShowInvoiceModal(true)} className="btn-primary flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Generate Invoice
            </button>
          )}
          {invoice && (
            <button onClick={() => navigate(`/invoices/${invoice._id}`)} className="btn-secondary flex items-center gap-2">
              <Download className="h-4 w-4" />
              View Invoice
            </button>
          )}
        </div>
      </div>

      {/* Order Info */}
      <div className="grid grid-cols-3 gap-6">
        <div className="card p-6">
          <h3 className="text-sm font-medium text-gray-500 mb-2">Order Status</h3>
          <p className="text-lg font-semibold text-gray-900">{order.status}</p>
        </div>
        <div className="card p-6">
          <h3 className="text-sm font-medium text-gray-500 mb-2">Approval Status</h3>
          <p className="text-lg font-semibold text-gray-900">{order.approvalStatus}</p>
        </div>
        <div className="card p-6">
          <h3 className="text-sm font-medium text-gray-500 mb-2">Total Amount</h3>
          <p className="text-lg font-semibold text-gray-900">{formatCurrency(order.totals?.grandTotal || 0)}</p>
        </div>
      </div>

      {/* Items */}
      <div className="card">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Order Items</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Product</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Quantity</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Unit Price</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Total</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {order.items.map((item: any, index: number) => (
                <tr key={index}>
                  <td className="px-6 py-4 text-sm text-gray-900">{item.name || item.productId?.name}</td>
                  <td className="px-6 py-4 text-sm text-gray-900 text-right">{item.quantity}</td>
                  <td className="px-6 py-4 text-sm text-gray-900 text-right">{formatCurrency(item.unitPrice)}</td>
                  <td className="px-6 py-4 text-sm text-gray-900 text-right">{formatCurrency(item.totalAmount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Delivery Proof */}
      {order.deliveryProof?.imageUrl && (
        <div className="card">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <Package className="h-5 w-5" />
              Delivery Proof
            </h2>
          </div>
          <div className="p-6">
            <img
              src={order.deliveryProof.imageUrl}
              alt="Delivery proof"
              className="max-w-2xl w-full rounded-lg border border-gray-200"
            />
            <p className="text-sm text-gray-600 mt-3">
              Uploaded on {formatDateTime(order.deliveryProof.uploadedAt)}
            </p>
          </div>
        </div>
      )}

      {/* Status Management */}
      {order.status !== 'delivered' && order.status !== 'cancelled' && order.status !== 'rejected' && (
        <div className="card">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <Truck className="h-5 w-5" />
              Order Status Management
            </h2>
          </div>
          <div className="p-6 space-y-6">
            {/* Status Transition Buttons */}
            <div>
              <p className="text-sm text-gray-600 mb-3">Current status: <span className="font-semibold">{order.status}</span></p>
              <div className="flex gap-3 flex-wrap">
                {order.status === 'approved' && (
                  <button
                    onClick={() => handleStatusChange('processing')}
                    disabled={updatingStatus}
                    className="btn-primary flex items-center gap-2"
                  >
                    <Clock className="h-4 w-4" />
                    Mark Processing
                  </button>
                )}
                {order.status === 'processing' && (
                  <button
                    onClick={() => handleStatusChange('shipped')}
                    disabled={updatingStatus}
                    className="btn-primary flex items-center gap-2"
                  >
                    <Truck className="h-4 w-4" />
                    Mark Shipped
                  </button>
                )}
                {order.status === 'shipped' && (
                  <button
                    onClick={() => handleStatusChange('delivered')}
                    disabled={updatingStatus || !order.deliveryProof?.imageUrl}
                    className="btn-primary flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <CheckCircle className="h-4 w-4" />
                    Mark Delivered
                  </button>
                )}
                {updatingStatus && (
                  <span className="text-sm text-gray-500 self-center">Updating...</span>
                )}
              </div>
              {order.status === 'shipped' && !order.deliveryProof?.imageUrl && (
                <p className="text-sm text-amber-600 mt-2">⚠️ Upload delivery proof before marking as delivered</p>
              )}
            </div>

            {/* Delivery Proof Upload */}
            {order.status === 'shipped' && !order.deliveryProof?.imageUrl && (
              <div className="border-t border-gray-200 pt-6">
                <h3 className="text-md font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <Camera className="h-4 w-4" />
                  Upload Delivery Proof
                </h3>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageSelect}
                  className="hidden"
                  id="dashboard-delivery-proof"
                />
                {!imagePreview ? (
                  <label
                    htmlFor="dashboard-delivery-proof"
                    className="flex flex-col items-center justify-center border-2 border-dashed border-gray-300 rounded-lg p-8 cursor-pointer hover:border-primary-500 transition-colors"
                  >
                    <Upload className="w-10 h-10 text-gray-400 mb-2" />
                    <p className="text-sm font-medium text-gray-700">Click to select delivery photo</p>
                    <p className="text-xs text-gray-500">PNG, JPG up to 5MB</p>
                  </label>
                ) : (
                  <div>
                    <div className="relative mb-4 inline-block">
                      <img src={imagePreview} alt="Preview" className="max-w-md w-full rounded-lg border border-gray-200" />
                      <button
                        onClick={clearImageSelection}
                        className="absolute top-2 right-2 bg-red-500 text-white p-1.5 rounded-full hover:bg-red-600"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <div>
                      <button
                        onClick={handleUploadProof}
                        disabled={uploadingProof}
                        className="btn-primary flex items-center gap-2"
                      >
                        {uploadingProof ? 'Uploading...' : 'Upload Proof'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Invoice Modal */}
      {showInvoiceModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Generate Invoice</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Payment Terms</label>
                <select
                  value={invoiceData.paymentTerms}
                  onChange={(e) => setInvoiceData({ ...invoiceData, paymentTerms: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                >
                  <option value="Net 15">Net 15</option>
                  <option value="Net 30">Net 30</option>
                  <option value="Net 45">Net 45</option>
                  <option value="Net 60">Net 60</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes (Optional)</label>
                <textarea
                  value={invoiceData.notes}
                  onChange={(e) => setInvoiceData({ ...invoiceData, notes: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                  placeholder="Add any notes for the customer..."
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowInvoiceModal(false)}
                className="flex-1 btn-secondary"
                disabled={generating}
              >
                Cancel
              </button>
              <button
                onClick={handleGenerateInvoice}
                className="flex-1 btn-primary"
                disabled={generating}
              >
                {generating ? 'Generating...' : 'Generate Invoice'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
