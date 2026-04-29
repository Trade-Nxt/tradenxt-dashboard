import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Download, CheckCircle, FileText } from 'lucide-react';
import { invoiceService } from '@/services/invoiceService';
import { formatCurrency } from '@/lib/utils';
import procuraiLogo from '@/assets/procurai-logo.png';

export default function InvoiceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [invoice, setInvoice] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showPaymentDialog, setShowPaymentDialog] = useState(false);

  useEffect(() => { if (id) fetchInvoice(); }, [id]);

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

  const confirmPayment = async () => {
    try {
      await invoiceService.updateInvoiceStatus(id!, 'paid');
      setShowPaymentDialog(false);
      fetchInvoice();
    } catch (error) {
      alert('Failed to update invoice');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'paid': return 'bg-green-100 text-green-800';
      case 'sent': return 'bg-blue-100 text-blue-800';
      case 'cancelled': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center py-20">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600" />
    </div>
  );

  if (!invoice) return (
    <div className="text-center py-20">
      <p className="text-gray-500">Invoice not found</p>
      <button onClick={() => navigate('/invoices')} className="btn-primary mt-4">Back to Inbound Invoices</button>
    </div>
  );

  const isCombined = invoice.invoiceType === 'combined';

  // Group items by challanNumber for combined invoices
  const groupedItems: Record<string, any[]> = {};
  if (isCombined && invoice.items?.length > 0) {
    for (const item of invoice.items) {
      const key = item.challanNumber || 'Other';
      if (!groupedItems[key]) groupedItems[key] = [];
      groupedItems[key].push(item);
    }
  }

  // Find challan date for a given challanNumber
  const getChallanDate = (challanNumber: string) => {
    const ref = invoice.challans?.find((c: any) => c.challanNumber === challanNumber);
    return ref?.challanDate ? new Date(ref.challanDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
  };

  return (
    <div className="space-y-6">
      <button onClick={() => navigate('/invoices')} className="flex items-center gap-2 text-gray-600 hover:text-gray-900">
        <ArrowLeft className="h-4 w-4" /> Back to Inbound Invoices
      </button>

      <div className="card p-8">
        {/* Header */}
        <div className="flex justify-between items-start mb-8 pb-6 border-b border-gray-200">
          <div>
            {/* ProcurAI Logo */}
            <img src={procuraiLogo} alt="ProcurAI" className="h-10 w-auto object-contain mb-3" />
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-3xl font-bold text-gray-900">{invoice.invoiceNumber}</h1>
              {isCombined && (
                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                  Combined Invoice
                </span>
              )}
            </div>
            {!isCombined && invoice.orderId && (
              <p className="text-gray-600">
                Order: <span className="font-medium text-primary-600 cursor-pointer hover:underline"
                  onClick={() => navigate(`/orders/${invoice.orderId._id || invoice.orderId}`)}>
                  {invoice.orderId.orderNumber || invoice.orderId}
                </span>
              </p>
            )}
            {isCombined && invoice.billingAddress?.branchName && (
              <p className="text-gray-600">Branch: <span className="font-medium text-gray-900">{invoice.billingAddress.branchName}</span></p>
            )}
          </div>
          <div className="flex items-center gap-3">
            <span className={`px-3 py-1 text-sm font-semibold rounded-full ${getStatusColor(invoice.status)}`}>
              {invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1)}
            </span>
            {invoice.status !== 'paid' && (
              <button onClick={() => setShowPaymentDialog(true)} className="btn-primary flex items-center gap-2">
                <CheckCircle className="h-4 w-4" /> Mark as Paid
              </button>
            )}
            <button onClick={() => window.print()} className="btn-secondary flex items-center gap-2">
              <Download className="h-4 w-4" /> Download PDF
            </button>
          </div>
        </div>

        {/* Details grid */}
        <div className="grid grid-cols-2 gap-6 mb-8">
          <div>
            <h3 className="text-sm font-semibold text-gray-900 mb-3">Invoice Details</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Invoice Date:</span>
                <span className="font-medium">{new Date(invoice.invoiceDate || invoice.createdAt).toLocaleDateString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Due Date:</span>
                <span className="font-medium">{new Date(invoice.dueDate).toLocaleDateString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Payment Terms:</span>
                <span className="font-medium">{invoice.paymentTerms}</span>
              </div>
              {invoice.billingPeriod?.startDate && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Billing Period:</span>
                  <span className="font-medium">
                    {new Date(invoice.billingPeriod.startDate).toLocaleDateString()} — {new Date(invoice.billingPeriod.endDate).toLocaleDateString()}
                  </span>
                </div>
              )}
              {invoice.paidAt && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Paid On:</span>
                  <span className="font-medium text-green-600">{new Date(invoice.paidAt).toLocaleDateString()}</span>
                </div>
              )}
              {invoice.deliveryChallanNumber && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Delivery Challan No:</span>
                  <span className="font-medium">{invoice.deliveryChallanNumber}</span>
                </div>
              )}
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-gray-900 mb-3">
              {isCombined ? 'Bill To' : 'Customer Details'}
            </h3>
            <div className="text-sm text-gray-600">
              {isCombined && invoice.billingAddress ? (
                <>
                  <p className="font-medium text-gray-900">{invoice.billingAddress.gstTradeName || invoice.billingAddress.branchName}</p>
                  <p>{invoice.billingAddress.addressLine1}</p>
                  {invoice.billingAddress.addressLine2 && <p>{invoice.billingAddress.addressLine2}</p>}
                  <p>{invoice.billingAddress.city}, {invoice.billingAddress.state} — {invoice.billingAddress.pincode}</p>
                  {invoice.billingAddress.gstin && <p className="mt-1 font-mono text-xs">GSTIN: {invoice.billingAddress.gstin}</p>}
                </>
              ) : invoice.customerId ? (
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

        {/* Challans covered — combined only */}
        {isCombined && invoice.challans?.length > 0 && (
          <div className="mb-8">
            <h3 className="text-sm font-semibold text-gray-900 mb-3">Delivery Challans Covered ({invoice.challans.length})</h3>
            <div className="border border-gray-200 rounded-xl overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase">DC Number</th>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase">Date</th>
                    <th className="text-right px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {invoice.challans.map((c: any) => (
                    <tr key={c.challanId}>
                      <td className="px-4 py-2.5 font-mono font-semibold text-gray-900">{c.challanNumber}</td>
                      <td className="px-4 py-2.5 text-gray-600">
                        {c.challanDate ? new Date(c.challanDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <button onClick={() => navigate(`/challans/${c.challanId}`)}
                          className="text-xs text-primary-600 hover:underline font-medium flex items-center gap-1 ml-auto">
                          <FileText className="w-3 h-3" /> View Challan
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Items Table */}
        <div className="mb-8">
          <h3 className="text-sm font-semibold text-gray-900 mb-3">Items</h3>
          {invoice.items && invoice.items.length > 0 ? (
            isCombined ? (
              // Grouped by challan
              <div className="space-y-4">
                {Object.entries(groupedItems).map(([challanNum, items]) => (
                  <div key={challanNum} className="border border-gray-200 rounded-xl overflow-hidden">
                    <div className="bg-slate-50 px-4 py-2.5 border-b border-gray-200 flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-600 uppercase tracking-wide">DC:</span>
                      <span className="font-mono font-bold text-sm text-slate-900">{challanNum}</span>
                      {getChallanDate(challanNum) && (
                        <span className="text-xs text-slate-500 ml-1">({getChallanDate(challanNum)})</span>
                      )}
                    </div>
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50 border-b border-gray-100">
                        <tr>
                          <th className="text-left px-4 py-2 text-xs font-semibold text-gray-500">Item</th>
                          <th className="text-right px-4 py-2 text-xs font-semibold text-gray-500">Qty</th>
                          <th className="text-right px-4 py-2 text-xs font-semibold text-gray-500">Unit Price</th>
                          <th className="text-right px-4 py-2 text-xs font-semibold text-gray-500">GST</th>
                          <th className="text-right px-4 py-2 text-xs font-semibold text-gray-500">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-50">
                        {items.map((item: any, i: number) => (
                          <tr key={i}>
                            <td className="px-4 py-2.5">
                              <div className="font-medium text-gray-900">{item.name}</div>
                              {item.sku && <div className="text-xs text-gray-500">HSN: {item.sku}</div>}
                            </td>
                            <td className="px-4 py-2.5 text-right">{item.quantity}</td>
                            <td className="px-4 py-2.5 text-right">{item.unitPrice ? formatCurrency(item.unitPrice) : '—'}</td>
                            <td className="px-4 py-2.5 text-right">{item.gstRate != null ? `${item.gstRate}%` : '—'}</td>
                            <td className="px-4 py-2.5 text-right font-medium">{item.totalAmount ? formatCurrency(item.totalAmount) : '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ))}
              </div>
            ) : (
              // Single invoice — flat table
              <table className="w-full">
                <thead className="bg-gray-50 border-y border-gray-200">
                  <tr>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-900">Item</th>
                    <th className="text-right px-4 py-3 text-xs font-semibold text-gray-900">Qty</th>
                    <th className="text-right px-4 py-3 text-xs font-semibold text-gray-900">Unit Price</th>
                    <th className="text-right px-4 py-3 text-xs font-semibold text-gray-900">GST</th>
                    <th className="text-right px-4 py-3 text-xs font-semibold text-gray-900">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {invoice.items.map((item: any, index: number) => (
                    <tr key={index}>
                      <td className="px-4 py-3">
                        <div className="font-medium text-gray-900">{item.name}</div>
                        {item.sku && <div className="text-xs text-gray-500">SKU: {item.sku}</div>}
                      </td>
                      <td className="px-4 py-3 text-right text-sm">{item.quantity}</td>
                      <td className="px-4 py-3 text-right text-sm">{formatCurrency(item.unitPrice)}</td>
                      <td className="px-4 py-3 text-right text-sm">{item.gstRate}%</td>
                      <td className="px-4 py-3 text-right font-medium">{formatCurrency(item.totalAmount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          ) : (
            <div className="text-center py-8 text-gray-500"><p>No items found for this invoice</p></div>
          )}
        </div>

        {/* Totals */}
        <div className="flex justify-end">
          <div className="w-80 space-y-2">
            {invoice.totals ? (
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
            ) : (
              <div className="flex justify-between text-lg font-bold pt-2 border-t border-gray-200">
                <span>Total Amount:</span>
                <span>{formatCurrency(invoice.amount)}</span>
              </div>
            )}
          </div>
        </div>

        {invoice.notes && (
          <div className="mt-8 pt-6 border-t border-gray-200">
            <h3 className="text-sm font-semibold text-gray-900 mb-2">Notes</h3>
            <p className="text-sm text-gray-600">{invoice.notes}</p>
          </div>
        )}
      </div>

      {/* Payment dialog */}
      {showPaymentDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-96">
            <h3 className="text-lg font-semibold mb-4">Mark as Paid</h3>
            <p className="text-gray-600 mb-6">Are you sure you want to mark this invoice as paid?</p>
            <div className="flex gap-3 justify-end">
              <button onClick={() => setShowPaymentDialog(false)} className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50">No</button>
              <button onClick={confirmPayment} className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700">Yes</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
