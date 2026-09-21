import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Download, FileText, BarChart2, AlertTriangle, ShieldAlert, ChevronDown, ChevronUp, CheckCircle, XCircle, Edit3 } from 'lucide-react';
import { format } from 'date-fns';
import { invoiceService } from '@/services/invoiceService';
import InvoicePrintTemplate from '@/components/Invoice/InvoicePrintTemplate';
import companyConfig from '@/constants/companyConfig';

const MATCH_STATUS_STYLES: Record<string, string> = {
  matched:        'bg-green-100 text-green-800',
  partial:        'bg-yellow-100 text-yellow-800',
  pending_review: 'bg-orange-100 text-orange-800',
  approved:       'bg-green-100 text-green-800',
  rejected:       'bg-red-100 text-red-800',
  mismatched:     'bg-red-100 text-red-800',
  pending:        'bg-gray-100 text-gray-600',
};

const FLAG_SEVERITY_STYLES: Record<string, string> = {
  critical: 'bg-red-50 border-red-200 text-red-800',
  warning:  'bg-yellow-50 border-yellow-200 text-yellow-800',
  info:     'bg-blue-50 border-blue-200 text-blue-800',
};

const LINE_STATUS_STYLES: Record<string, string> = {
  AUTO_MATCHED:          'bg-green-100 text-green-700',
  MATCHED_WITH_VARIANCE: 'bg-yellow-100 text-yellow-700',
  EXCEPTION:             'bg-red-100 text-red-700',
};

export default function InvoiceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [invoice, setInvoice] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // 3WM panel
  const [showFlags, setShowFlags]             = useState(true);
  const [showLines, setShowLines]             = useState(true);
  const [reviewAction, setReviewAction]       = useState<'approve' | 'reject' | 'override' | ''>('');
  const [overrideReason, setOverrideReason]   = useState('');
  const [submitting, setSubmitting]           = useState(false);
  const [reviewError, setReviewError]         = useState('');
  const [reviewSuccess, setReviewSuccess]     = useState('');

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

  const handleReview = async () => {
    if (!reviewAction || !id) return;
    if (reviewAction === 'override' && !overrideReason.trim()) {
      setReviewError('Override reason is required');
      return;
    }
    setSubmitting(true);
    setReviewError('');
    try {
      await invoiceService.reviewThreeWayMatch(id, {
        action: reviewAction,
        overrideReason: overrideReason.trim() || undefined
      });
      setReviewSuccess(`Invoice ${reviewAction}d successfully`);
      setReviewAction('');
      setOverrideReason('');
      await fetchInvoice();
    } catch (err: any) {
      setReviewError(err.response?.data?.error || 'Review action failed');
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'paid':      return 'bg-green-100 text-green-800';
      case 'sent':      return 'bg-blue-100 text-blue-800';
      case 'cancelled': return 'bg-gray-100 text-gray-800';
      default:          return 'bg-gray-100 text-gray-800';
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
    subtotal:   invoice.totals?.subtotal ?? 0,
    cgstTotal:  invoice.totals ? invoice.totals.gstTotal / 2 : 0,
    sgstTotal:  invoice.totals ? invoice.totals.gstTotal / 2 : 0,
    total:      invoice.totals?.grandTotal ?? invoice.amount ?? 0,
    amountPaid: 0,
    rounding:   0,
  };

  const twm = invoice.threeWayMatch;

  return (
    <div className="space-y-4">
      {/* Action bar — hidden on print */}
      <div className="flex items-center justify-between print:hidden">
        <button onClick={() => navigate('/invoices')} className="flex items-center gap-2 text-gray-600 hover:text-gray-900 font-medium text-sm">
          <ArrowLeft className="h-4 w-4" /> Back to Inbound Invoices
        </button>
        <div className="flex items-center gap-3">
          {invoice.forceClosedDueToSettingChange && (
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-orange-100 text-orange-700 border border-orange-200">
              ⚡ Force Closed · Invoice Setting Change
            </span>
          )}
          <span className={`px-3 py-1 text-sm font-semibold rounded-full ${getStatusColor(invoice.status)}`}>
            {invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1)}
          </span>
          {invoice.orderId && (
            <button
              onClick={() => navigate(`/orders/${invoice.orderId._id || invoice.orderId}`)}
              className="btn-secondary flex items-center gap-2 text-sm"
            >
              <FileText className="h-4 w-4" /> View Order
            </button>
          )}
          <button onClick={() => {
            const iframe = document.createElement('iframe');
            iframe.style.cssText = 'position:fixed;top:0;left:0;width:0;height:0;border:none;opacity:0;';
            iframe.src = `/invoices/${id}/print`;
            document.body.appendChild(iframe);
            iframe.onload = () => {
              setTimeout(() => {
                iframe.contentWindow?.print();
                setTimeout(() => document.body.removeChild(iframe), 2000);
              }, 500);
            };
          }} className="flex items-center gap-2 gradient-brand text-white px-5 py-2 rounded-xl text-sm font-semibold shadow-brand hover:opacity-90 transition-all">
            <Download className="h-4 w-4" /> Download Consolidated Invoice
          </button>
        </div>
      </div>

      {/* Invoice document */}
      <div className="invoice-screen-preview shadow-lg rounded-xl overflow-hidden border border-gray-200">
        <InvoicePrintTemplate invoice={printInvoice} company={companyConfig} />
      </div>

      {/* ── 3-Way Match Panel ── (disabled for consolidated invoices) */}
      {twm && invoice.invoiceType !== 'consolidated' && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm print:hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <BarChart2 className="h-5 w-5 text-violet-600" />
              <h2 className="font-semibold text-gray-900">3-Way Match Result</h2>
            </div>
            <div className="flex items-center gap-3">
              {twm.matchedAt && (
                <span className="text-xs text-gray-400">
                  {format(new Date(twm.matchedAt), 'MMM dd, yyyy HH:mm')}
                </span>
              )}
              <span className={`px-3 py-1 rounded-full text-xs font-semibold ${MATCH_STATUS_STYLES[twm.status] || 'bg-gray-100 text-gray-600'}`}>
                {twm.status?.replace('_', ' ').toUpperCase()}
              </span>
            </div>
          </div>

          <div className="px-6 py-5 space-y-6">
            {/* Score + review info */}
            <div className="flex items-center gap-6">
              <div className="text-center">
                <p className="text-3xl font-bold text-gray-900">{twm.matchScore ?? 0}%</p>
                <p className="text-xs text-gray-500 mt-0.5">Match Score</p>
              </div>
              {twm.reviewAction && (
                <div className="flex-1 bg-gray-50 rounded-lg px-4 py-3 text-sm text-gray-700">
                  <span className="font-semibold capitalize">{twm.reviewAction}d</span> by admin
                  {twm.reviewedAt && (
                    <span className="text-gray-500"> · {format(new Date(twm.reviewedAt), 'MMM dd, yyyy')}</span>
                  )}
                  {twm.overrideReason && (
                    <p className="mt-1 text-gray-600 italic">"{twm.overrideReason}"</p>
                  )}
                </div>
              )}
            </div>

            {/* Flags */}
            {twm.flags?.length > 0 && (
              <div>
                <button
                  onClick={() => setShowFlags(v => !v)}
                  className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-3 hover:text-gray-900"
                >
                  <ShieldAlert className="h-4 w-4 text-orange-500" />
                  Flags ({twm.flags.length})
                  {showFlags ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                </button>
                {showFlags && (
                  <div className="space-y-2">
                    {twm.flags.map((flag: any, i: number) => (
                      <div key={i} className={`flex items-start gap-3 px-4 py-3 rounded-lg border text-sm ${FLAG_SEVERITY_STYLES[flag.severity] || 'bg-gray-50 border-gray-200 text-gray-700'}`}>
                        <AlertTriangle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                        <div>
                          <span className="font-semibold">{flag.code}</span>
                          {flag.itemName && <span className="text-xs ml-2 opacity-70">· {flag.itemName}</span>}
                          <p className="mt-0.5 opacity-90">{flag.message}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Line Results */}
            {twm.lineResults?.length > 0 && (
              <div>
                <button
                  onClick={() => setShowLines(v => !v)}
                  className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-3 hover:text-gray-900"
                >
                  <FileText className="h-4 w-4 text-violet-500" />
                  Line Results ({twm.lineResults.length})
                  {showLines ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                </button>
                {showLines && (
                  <div className="overflow-x-auto">
                    <table className="min-w-full text-sm border-collapse">
                      <thead>
                        <tr className="bg-gray-50 border-b border-gray-200">
                          <th className="text-left px-3 py-2.5 text-xs font-semibold text-gray-500 uppercase">Item</th>
                          <th className="text-right px-3 py-2.5 text-xs font-semibold text-gray-500 uppercase">PO Qty</th>
                          <th className="text-right px-3 py-2.5 text-xs font-semibold text-gray-500 uppercase">GRN Qty</th>
                          <th className="text-right px-3 py-2.5 text-xs font-semibold text-gray-500 uppercase">Inv Qty</th>
                          <th className="text-right px-3 py-2.5 text-xs font-semibold text-gray-500 uppercase">Price Δ</th>
                          <th className="text-center px-3 py-2.5 text-xs font-semibold text-gray-500 uppercase">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {twm.lineResults.map((line: any, i: number) => (
                          <tr key={i} className="border-b border-gray-100 hover:bg-gray-50">
                            <td className="px-3 py-3 font-medium text-gray-900 capitalize">{line.itemName}</td>
                            <td className="px-3 py-3 text-right text-gray-700">{line.orderQty ?? '—'}</td>
                            <td className="px-3 py-3 text-right text-gray-700">{line.challanQty ?? '—'}</td>
                            <td className="px-3 py-3 text-right text-gray-700">{line.invoiceQty ?? '—'}</td>
                            <td className={`px-3 py-3 text-right font-medium ${
                              line.priceDelta == null ? 'text-gray-400'
                              : line.priceDelta > 0 ? 'text-red-600'
                              : line.priceDelta < 0 ? 'text-green-600'
                              : 'text-gray-500'
                            }`}>
                              {line.priceDelta == null ? '—' : `${line.priceDelta > 0 ? '+' : ''}₹${line.priceDelta}`}
                            </td>
                            <td className="px-3 py-3 text-center">
                              <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${LINE_STATUS_STYLES[line.lineStatus] || 'bg-gray-100 text-gray-600'}`}>
                                {line.lineStatus === 'AUTO_MATCHED' ? 'Matched'
                                  : line.lineStatus === 'MATCHED_WITH_VARIANCE' ? 'Variance'
                                  : line.reasonCode || 'Exception'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* Review Action Form — only for pending_review */}
            {twm.status === 'pending_review' && (
              <div className="border-t border-gray-100 pt-5">
                <div className="flex items-center gap-2 mb-4">
                  <Edit3 className="h-4 w-4 text-gray-500" />
                  <h3 className="text-sm font-semibold text-gray-900">Review Decision</h3>
                </div>

                {reviewSuccess && (
                  <div className="mb-4 flex items-center gap-2 px-4 py-3 bg-green-50 border border-green-200 rounded-lg text-sm text-green-800">
                    <CheckCircle className="h-4 w-4 flex-shrink-0" />{reviewSuccess}
                  </div>
                )}
                {reviewError && (
                  <div className="mb-4 flex items-center gap-2 px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">
                    <XCircle className="h-4 w-4 flex-shrink-0" />{reviewError}
                  </div>
                )}

                <div className="flex items-center gap-3 mb-4">
                  {(['approve', 'reject', 'override'] as const).map(action => (
                    <button
                      key={action}
                      onClick={() => { setReviewAction(action); setReviewError(''); setReviewSuccess(''); }}
                      className={`px-4 py-2 rounded-lg text-sm font-semibold border-2 transition-colors capitalize ${
                        reviewAction === action
                          ? action === 'reject'
                            ? 'border-red-500 bg-red-50 text-red-800'
                            : 'border-green-500 bg-green-50 text-green-800'
                          : 'border-gray-200 text-gray-600 hover:border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      {action === 'approve'  && <CheckCircle className="inline h-3.5 w-3.5 mr-1.5" />}
                      {action === 'reject'   && <XCircle     className="inline h-3.5 w-3.5 mr-1.5" />}
                      {action === 'override' && <Edit3       className="inline h-3.5 w-3.5 mr-1.5" />}
                      {action}
                    </button>
                  ))}
                </div>

                {reviewAction === 'override' && (
                  <textarea
                    value={overrideReason}
                    onChange={e => setOverrideReason(e.target.value)}
                    rows={3}
                    placeholder="Explain why this invoice is being overridden..."
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 resize-none mb-4"
                  />
                )}

                {reviewAction && (
                  <button
                    onClick={handleReview}
                    disabled={submitting}
                    className="px-5 py-2 bg-primary-600 text-white rounded-lg text-sm font-semibold hover:bg-primary-700 disabled:opacity-50 transition-colors"
                  >
                    {submitting ? 'Submitting...' : `Confirm ${reviewAction}`}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
