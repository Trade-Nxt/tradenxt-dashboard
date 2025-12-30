import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Download, CheckCircle } from 'lucide-react';
import { invoiceService } from '@/services/invoiceService';
import { formatCurrency } from '@/lib/utils';

export default function InvoiceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [invoice, setInvoice] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showPaymentDialog, setShowPaymentDialog] = useState(false);

  useEffect(() => {
    if (id) {
      fetchInvoice();
    }
  }, [id]);

  const fetchInvoice = async () => {
    try {
      const response = await invoiceService.getInvoiceById(id!);
      setInvoice(response.invoice);
    } catch (error) {
      console.error('Failed to fetch invoice:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsPaid = async () => {
    setShowPaymentDialog(true);
  };

  const confirmPayment = async () => {
    try {
      await invoiceService.updateInvoiceStatus(id!, 'paid');
      setShowPaymentDialog(false);
      fetchInvoice();
      alert('Invoice successfully marked as paid!');
    } catch (error) {
      console.error('Failed to update invoice:', error);
      alert('Failed to update invoice');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'paid': return 'bg-green-100 text-green-800';
      case 'sent': return 'bg-blue-100 text-blue-800';
      case 'pending': return 'bg-red-100 text-red-800';
      case 'cancelled': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="text-center py-20">
        <p className="text-gray-500">Invoice not found</p>
        <button onClick={() => navigate('/invoices')} className="btn-primary mt-4">
          Back to Invoices
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <button
        onClick={() => navigate('/invoices')}
        className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Invoices
      </button>

      <div className="card p-8">
        {/* Header */}
        <div className="flex justify-between items-start mb-8 pb-6 border-b border-gray-200">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">{invoice.invoiceNumber}</h1>
            {invoice.orderId && (
              <p className="text-gray-600">
                Order: <span 
                  className="font-medium text-primary-600 cursor-pointer hover:underline"
                  onClick={() => navigate(`/orders/${invoice.orderId._id || invoice.orderId}`)}
                >
                  {invoice.orderId.orderNumber || invoice.orderId}
                </span>
              </p>
            )}
          </div>
          <div className="flex items-center gap-3">
            <span className={`px-3 py-1 text-sm font-semibold rounded-full ${getStatusColor(invoice.status)}`}>
              {invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1)}
            </span>
            {invoice.status !== 'paid' && (
              <button onClick={handleMarkAsPaid} className="btn-primary flex items-center gap-2">
                <CheckCircle className="h-4 w-4" />
                Mark as Paid
              </button>
            )}
            <button onClick={() => window.print()} className="btn-secondary flex items-center gap-2">
              <Download className="h-4 w-4" />
              Download PDF
            </button>
          </div>
        </div>

        {/* Dates & Details */}
        <div className="grid grid-cols-2 gap-6 mb-8">
          <div>
            <h3 className="text-sm font-semibold text-gray-900 mb-3">Invoice Details</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Invoice Date:</span>
                <span className="font-medium">{invoice.invoiceDate ? new Date(invoice.invoiceDate).toLocaleDateString() : new Date(invoice.createdAt).toLocaleDateString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Due Date:</span>
                <span className="font-medium">{new Date(invoice.dueDate).toLocaleDateString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Payment Terms:</span>
                <span className="font-medium">{invoice.paymentTerms}</span>
              </div>
              {invoice.paidAt && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Paid On:</span>
                  <span className="font-medium text-green-600">{new Date(invoice.paidAt).toLocaleDateString()}</span>
                </div>
              )}
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-gray-900 mb-3">Customer Details</h3>
            <div className="text-sm text-gray-600">
              {invoice.customerId ? (
                <>
                  <p className="font-medium text-gray-900">{invoice.customerId.companyName}</p>
                  <p>{invoice.customerId.addresses?.billing?.street}</p>
                  <p>{invoice.customerId.addresses?.billing?.city}, {invoice.customerId.addresses?.billing?.state}</p>
                  <p>{invoice.customerId.addresses?.billing?.pincode}</p>
                </>
              ) : (
                <p className="text-gray-500">No customer information available</p>
              )}
            </div>
          </div>
        </div>

        {/* Items Table */}
        <div className="mb-8">
          <h3 className="text-sm font-semibold text-gray-900 mb-3">Items</h3>
          {/* {invoice.items && invoice.items.length > 0 ? (
            <table className="w-full">
              <thead className="bg-gray-50 border-y border-gray-200">
                <tr>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-900">Item</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-gray-900">Qty</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-gray-900">Price</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-gray-900">GST</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-gray-900">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {invoice.items.map((item: any, index: number) => (
                  <tr key={index}>
                    <td className="px-4 py-3">
                      <div className="font-medium text-gray-900">{item.name}</div>
                      <div className="text-xs text-gray-500">SKU: {item.sku}</div>
                    </td>
                    <td className="px-4 py-3 text-right text-sm">{item.quantity}</td>
                    <td className="px-4 py-3 text-right text-sm">{formatCurrency(item.unitPrice)}</td>
                    <td className="px-4 py-3 text-right text-sm">{item.gstRate}%</td>
                    <td className="px-4 py-3 text-right font-medium">{formatCurrency(item.totalAmount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : ( */}
            <div className="text-center py-8 text-gray-500">
              <p>No items found for this invoice</p>
            </div>
          {/* )} */}
        </div>

        {/* Totals */}
        <div className="flex justify-end">
          <div className="w-80 space-y-2">
            {/* {invoice.totals ? (
              <>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Subtotal:</span>
                  <span className="font-medium">{formatCurrency(invoice.totals.subtotal)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">GST Total:</span>
                  <span className="font-medium">{formatCurrency(invoice.totals.gstTotal)}</span>
                </div>
                <div className="flex justify-between text-lg font-bold pt-2 border-t border-gray-200">
                  <span>Grand Total:</span>
                  <span>{formatCurrency(invoice.totals.grandTotal)}</span>
                </div>
              </>
            ) : ( */}
              <div className="flex justify-between text-lg font-bold pt-2 border-t border-gray-200">
                <span>Total Amount:</span>
                <span>{formatCurrency(invoice.amount)}</span>
              </div>
            {/* )} */}
          </div>
        </div>

        {/* Notes */}
        {invoice.notes && (
          <div className="mt-8 pt-6 border-t border-gray-200">
            <h3 className="text-sm font-semibold text-gray-900 mb-2">Notes</h3>
            <p className="text-sm text-gray-600">{invoice.notes}</p>
          </div>
        )}
      </div>

      {/* Payment Confirmation Dialog */}
      {showPaymentDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-96">
            <h3 className="text-lg font-semibold mb-4">Mark as Paid</h3>
            <p className="text-gray-600 mb-6">Are you sure you want to mark this invoice as paid?</p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setShowPaymentDialog(false)}
                className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                No
              </button>
              <button
                onClick={confirmPayment}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
              >
                Yes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
