import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Download, CheckCircle, FileText } from 'lucide-react';
import { invoiceService } from '@/services/invoiceService';
import InvoicePrintTemplate from '@/components/Invoice/InvoicePrintTemplate';
import companyConfig from '@/constants/companyConfig';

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
    } catch {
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

  // Build printInvoice prop
  const rawBa = invoice.billingAddress;
  const resolvedBillingAddress = rawBa
    ? { name: rawBa.gstTradeName || rawBa.branchName, street: rawBa.addressLine1, city: rawBa.city, state: rawBa.state, pincode: rawBa.pincode, country: rawBa.country || 'India', gstin: rawBa.gstin }
    : invoice.customerId
      ? { name: invoice.customerId.companyName, street: invoice.customerId.addresses?.billing?.street, city: invoice.customerId.addresses?.billing?.city, state: invoice.customerId.addresses?.billing?.state, pincode: invoice.customerId.addresses?.billing?.pincode, country: 'India', gstin: '' }
      : null;

  const rawSa = invoice.shippingAddress;
  const resolvedShippingAddress = rawSa?.addressLine1
    ? { name: '', street: rawSa.addressLine1, building: rawSa.addressLine2, city: rawSa.city, state: rawSa.state, pincode: rawSa.pincode, country: rawSa.country || 'India' }
    : null;

  const printInvoice = {
    ...invoice,
    subject: invoice.subject || '',
    placeOfSupply: invoice.placeOfSupply || '',
    challanIds: (invoice.challans || []).map((c: any) => c.challanNumber).filter(Boolean),
    billingAddress: resolvedBillingAddress,
    shippingAddress: resolvedShippingAddress,
    items: (invoice.items || []).map((item: any) => ({
      ...item,
      description: item.name,
      itemCode: item.sku || item.itemCode,
      sac: item.hsnCode || item.sac || '',
      rate: item.unitPrice ?? item.rate ?? 0,
      cgstRate: item.cgstRate ?? (item.gstRate != null ? item.gstRate / 2 : 9),
      cgstAmount: item.cgstAmount ?? ((item.unitPrice ?? 0) * item.quantity * ((item.gstRate ?? 18) / 2) / 100),
      sgstRate: item.sgstRate ?? (item.gstRate != null ? item.gstRate / 2 : 9),
      sgstAmount: item.sgstAmount ?? ((item.unitPrice ?? 0) * item.quantity * ((item.gstRate ?? 18) / 2) / 100),
      amount: item.totalAmount ?? item.amount ?? 0,
    })),
    subtotal: invoice.totals?.subtotal ?? 0,
    cgstTotal: invoice.totals ? invoice.totals.gstTotal / 2 : 0,
    sgstTotal: invoice.totals ? invoice.totals.gstTotal / 2 : 0,
    total: invoice.totals?.grandTotal ?? invoice.amount ?? 0,
    amountPaid: 0,
    rounding: 0,
  };

  return (
    <div className="space-y-4">
      {/* Action bar — hidden on print */}
      <div className="flex items-center justify-between print:hidden">
        <button onClick={() => navigate('/invoices')} className="flex items-center gap-2 text-gray-600 hover:text-gray-900 font-medium text-sm">
          <ArrowLeft className="h-4 w-4" /> Back to Inbound Invoices
        </button>
        <div className="flex items-center gap-3">
          <span className={`px-3 py-1 text-sm font-semibold rounded-full ${getStatusColor(invoice.status)}`}>
            {invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1)}
          </span>
          {invoice.status !== 'paid' && (
            <button onClick={() => setShowPaymentDialog(true)} className="btn-primary flex items-center gap-2">
              <CheckCircle className="h-4 w-4" /> Mark as Paid
            </button>
          )}
          {!invoice.orderId && (
            <></>
          )}
          {invoice.orderId && (
            <button
              onClick={() => navigate(`/orders/${invoice.orderId._id || invoice.orderId}`)}
              className="btn-secondary flex items-center gap-2 text-sm"
            >
              <FileText className="h-4 w-4" /> View Order
            </button>
          )}
          <button onClick={() => window.print()} className="btn-secondary flex items-center gap-2">
            <Download className="h-4 w-4" /> Download PDF
          </button>
        </div>
      </div>

      {/* ── Invoice document — always visible on screen + print ── */}
      <div className="invoice-screen-preview shadow-lg rounded-xl overflow-hidden border border-gray-200">
        <InvoicePrintTemplate invoice={printInvoice} company={companyConfig} />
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
