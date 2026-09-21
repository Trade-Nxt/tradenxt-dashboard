import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { api } from '@/services/api'
import { formatCurrency, formatDate } from '@/lib/utils'
import {
  ArrowLeft, Printer, CheckCircle2, Clock, AlertCircle, Send,
  Layers, Building2, MapPin, Hash, CreditCard, Shield
} from 'lucide-react'
import companyConfig from '@/constants/companyConfig'
import ProofOfPaymentModal from '@/components/modals/ProofOfPaymentModal'

function fmt(d: string) {
  return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
}

const STATUS_CONFIG: Record<string, { label: string; badge: string; bg: string; icon: any; color: string }> = {
  pending:  { label: 'Payment Pending',  badge: 'bg-amber-50 text-amber-700 border-amber-300',   bg: 'bg-amber-50',   icon: Clock,        color: 'text-amber-600' },
  invoiced: { label: 'Invoice Sent',     badge: 'bg-sky-50 text-sky-700 border-sky-300',         bg: 'bg-sky-50',     icon: Send,         color: 'text-sky-600' },
  paid:     { label: 'Payment Received', badge: 'bg-emerald-50 text-emerald-700 border-emerald-300', bg: 'bg-emerald-50', icon: CheckCircle2, color: 'text-emerald-600' },
  overdue:  { label: 'Overdue',          badge: 'bg-red-50 text-red-700 border-red-300',         bg: 'bg-red-50',     icon: AlertCircle,  color: 'text-red-600' },
}

const COMPANY = {
  name: companyConfig.name,
  address: companyConfig.address,
  address2: companyConfig.address2,
  gstin: companyConfig.gstin,
  phone: companyConfig.phone,
  email: companyConfig.email,
  bank: `${companyConfig.bankDetails.bankName} · A/C ${companyConfig.bankDetails.accountNumber} · IFSC ${companyConfig.bankDetails.ifsc}`,
}

export default function PaymentReceiptPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [payment, setPayment] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [showProof, setShowProof] = useState(false)

  useEffect(() => {
    api.get(`/payments/client/${id}`)
      .then(r => setPayment(r.data.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [id])

  const refetchPayment = () => {
    api.get(`/payments/client/${id}`)
      .then(r => setPayment(r.data.data))
      .catch(() => {})
  }

  const handlePrint = () => {
    if (!payment) return
    const inv      = payment.consolidatedInvoiceId
    const client   = payment.customerId
    const branch   = payment.branchId
    const orders   = payment.orderIds || []
    const isPaid   = payment.status === 'paid'
    const isOverdue = payment.status === 'overdue'
    const gstRate  = payment.tradeNxtPrice > 0 ? Math.round((payment.gstAmount / payment.tradeNxtPrice) * 100) : 18
    const daysDiff = payment.dueDate ? Math.floor((Date.now() - new Date(payment.dueDate).getTime()) / 86400000) : 0
    const addr     = branch?.billToAddress || client?.addresses?.billing
    const addrLine = addr ? [addr.addressLine1 || addr.street, addr.city, addr.state, addr.pincode ? `- ${addr.pincode}` : ''].filter(Boolean).join(', ') : ''

    const statusColor = isPaid ? '#059669' : isOverdue ? '#dc2626' : '#d97706'
    const statusLabel = isPaid ? 'Payment Received' : isOverdue ? `Overdue${daysDiff > 0 ? ` · ${daysDiff} days` : ''}` : 'Payment Pending'
    const statusBg    = isPaid ? '#ecfdf5' : isOverdue ? '#fef2f2' : '#fffbeb'

    const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Receipt ${payment.paymentNumber}</title>
  <style>
    @page { size: A4 portrait; margin: 14mm 16mm; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Segoe UI', Arial, sans-serif; font-size: 9pt; color: #111827; background: #fff; }
    .status-bar { background: ${statusBg}; border-bottom: 1px solid #e5e7eb; padding: 7px 20px; display: flex; justify-content: space-between; align-items: center; }
    .status-bar .label { font-weight: 700; font-size: 9pt; color: ${statusColor}; }
    .status-bar .ref { font-size: 8pt; color: #6b7280; font-family: monospace; }
    .body { padding: 20px 20px 16px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 16px; }
    .company-name { font-size: 14pt; font-weight: 900; color: #111827; margin-bottom: 3px; }
    .company-tag { font-size: 7pt; font-weight: 700; color: #6366f1; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 4px; }
    .company-meta { font-size: 7.5pt; color: #6b7280; line-height: 1.6; }
    .receipt-meta { text-align: right; }
    .receipt-num { font-size: 11pt; font-weight: 900; color: #111827; background: #f3f4f6; padding: 5px 10px; border-radius: 4px; display: inline-block; margin-bottom: 6px; }
    .receipt-meta p { font-size: 7.5pt; color: #6b7280; margin-bottom: 2px; }
    .receipt-meta strong { color: #111827; }
    hr.dashed { border: none; border-top: 1.5px dashed #d1d5db; margin: 14px 0; }
    hr.solid { border: none; border-top: 1px solid #e5e7eb; margin: 14px 0; }
    .two-col { display: flex; gap: 24px; }
    .two-col > div { flex: 1; }
    .section-label { font-size: 7pt; font-weight: 700; color: #9ca3af; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 6px; }
    .bill-name { font-size: 10pt; font-weight: 800; color: #111827; margin-bottom: 2px; }
    .bill-sub { font-size: 7.5pt; color: #6b7280; margin-bottom: 2px; }
    .inv-num { font-size: 10pt; font-weight: 800; color: #b45309; margin-bottom: 2px; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; }
    thead tr { background: #f9fafb; }
    th { font-size: 7.5pt; font-weight: 700; color: #6b7280; text-transform: uppercase; letter-spacing: 0.5px; padding: 8px 12px; border-bottom: 1px solid #e5e7eb; }
    th:last-child { text-align: right; }
    td { padding: 9px 12px; font-size: 8.5pt; color: #374151; border-bottom: 1px solid #f3f4f6; vertical-align: top; }
    td:last-child { text-align: right; }
    .td-main { font-weight: 600; color: #111827; font-size: 9pt; }
    .td-sub { font-size: 7.5pt; color: #9ca3af; margin-top: 2px; }
    .gst-row td { background: #fafafa; }
    tfoot tr td { background: #111827; color: #fff; font-weight: 700; padding: 11px 12px; }
    tfoot tr td:first-child { font-size: 9pt; text-transform: uppercase; letter-spacing: 0.5px; }
    tfoot tr td:last-child { font-size: 13pt; font-weight: 900; text-align: right; }
    .tfoot-sub { font-size: 7pt; color: #9ca3af; margin-top: 2px; font-weight: 400; }
    .breakdown { margin-top: 10px; border: 1px solid #e5e7eb; border-radius: 4px; padding: 10px 14px; background: #f9fafb; }
    .breakdown-title { font-size: 7pt; font-weight: 700; color: #9ca3af; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 6px; }
    .breakdown-row { display: flex; justify-content: space-between; font-size: 7.5pt; color: #6b7280; margin-bottom: 3px; }
    .breakdown-row strong { color: #111827; }
    .info-box { border-radius: 4px; padding: 10px 14px; margin-top: 14px; }
    .info-box.amber { background: #fffbeb; border: 1px solid #fcd34d; }
    .info-box.green { background: #ecfdf5; border: 1px solid #6ee7b7; }
    .info-box .box-title { font-size: 7.5pt; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 5px; }
    .info-box.amber .box-title { color: #92400e; }
    .info-box.green .box-title { color: #065f46; }
    .info-box p { font-size: 8pt; color: #374151; margin-bottom: 2px; }
    .footer { margin-top: 16px; border-top: 1.5px dashed #e5e7eb; padding-top: 10px; display: flex; justify-content: space-between; align-items: center; }
    .footer-left { font-size: 7.5pt; color: #9ca3af; }
    .footer-right { font-size: 7.5pt; color: #9ca3af; }
  </style>
</head>
<body>
  <div class="status-bar">
    <span class="label">${statusLabel}</span>
    ${isPaid && payment.paymentReference ? `<span class="ref">Ref: ${payment.paymentReference}</span>` : ''}
    ${isPaid && payment.paidAt ? `<span class="ref">Paid on ${fmt(payment.paidAt)}</span>` : ''}
  </div>
  <div class="body">
    <div class="header">
      <div>
        <div class="company-tag">Payment Receipt</div>
        <div class="company-name">${COMPANY.name}</div>
        <div class="company-meta">
          ${COMPANY.address}<br/>${COMPANY.address2}<br/>
          GSTIN: ${COMPANY.gstin} &nbsp;·&nbsp; ${COMPANY.email} &nbsp;·&nbsp; ${COMPANY.phone}
        </div>
      </div>
      <div class="receipt-meta">
        <div class="receipt-num">${payment.paymentNumber}</div>
        ${inv?.invoiceDate ? `<p>Invoice Date: <strong>${fmt(inv.invoiceDate)}</strong></p>` : ''}
        ${payment.dueDate ? `<p style="color:${isOverdue ? '#dc2626' : '#6b7280'}">Due Date: <strong>${fmt(payment.dueDate)}</strong></p>` : ''}
        ${inv?.paymentTerms ? `<p>Terms: <strong style="color:#7c3aed">${inv.paymentTerms}</strong></p>` : ''}
      </div>
    </div>

    <hr class="dashed" />

    <div class="two-col">
      <div>
        <div class="section-label">Bill To</div>
        <div class="bill-name">${client?.companyName || '—'}</div>
        ${branch && branch.companyName !== client?.companyName ? `<div class="bill-sub">${branch.companyName || branch.branchName || ''}</div>` : ''}
        ${client?.customerCode ? `<div class="bill-sub">Code: ${client.customerCode}</div>` : ''}
        ${client?.gstin ? `<div class="bill-sub">GSTIN: <strong>${client.gstin}</strong></div>` : ''}
        ${addrLine ? `<div class="bill-sub">${addrLine}</div>` : ''}
      </div>
      <div>
        <div class="section-label">Consolidated Invoice</div>
        ${inv ? `
          <div class="inv-num">${inv.invoiceNumber}</div>
          <div class="bill-sub">${orders.length} order${orders.length !== 1 ? 's' : ''} in this billing cycle</div>
          ${inv.invoiceDate ? `<div class="bill-sub">Issued: ${fmt(inv.invoiceDate)}</div>` : ''}
        ` : '<div class="bill-sub">—</div>'}
      </div>
    </div>

    <hr class="solid" />

    <div class="section-label" style="margin-bottom:0">Charge Summary</div>
    <table>
      <thead>
        <tr><th style="text-align:left">Description</th><th>Amount</th></tr>
      </thead>
      <tbody>
        <tr>
          <td>
            <div class="td-main">Procurement Services</div>
            <div class="td-sub">${orders.length} order${orders.length !== 1 ? 's' : ''} · Consolidated billing cycle</div>
          </td>
          <td><strong>${formatCurrency(payment.tradeNxtPrice)}</strong></td>
        </tr>
        <tr class="gst-row">
          <td>
            <div>GST @ ${gstRate}%</div>
            <div class="td-sub">CGST ${gstRate / 2}% + SGST ${gstRate / 2}%</div>
          </td>
          <td>${formatCurrency(payment.gstAmount)}</td>
        </tr>
      </tbody>
      <tfoot>
        <tr>
          <td>Total Amount Due<div class="tfoot-sub">Inclusive of all taxes</div></td>
          <td>${formatCurrency(payment.totalDue)}</td>
        </tr>
      </tfoot>
    </table>

    <div class="breakdown">
      <div class="breakdown-title">Internal Breakdown</div>
      <div class="breakdown-row"><span>Vendor Price</span><strong>${formatCurrency(payment.vendorPrice)}</strong></div>
      <div class="breakdown-row"><span>Margin Applied</span><strong style="color:#059669">${formatCurrency(payment.marginApplied)}</strong></div>
      <div class="breakdown-row"><span>Taxable (TradeNXT Price)</span><strong>${formatCurrency(payment.tradeNxtPrice)}</strong></div>
      <div class="breakdown-row"><span>GST</span><strong>${formatCurrency(payment.gstAmount)}</strong></div>
    </div>

    ${!isPaid ? `
    <div class="info-box amber">
      <div class="box-title">Payment Instructions</div>
      <p>${COMPANY.bank}</p>
      <p>Please use <strong>${payment.paymentNumber}</strong> as the payment reference.</p>
    </div>` : `
    <div class="info-box green">
      <div class="box-title">Payment Confirmed</div>
      <p>Received on ${fmt(payment.paidAt)}${payment.paymentReference ? ` · Ref: ${payment.paymentReference}` : ''}</p>
    </div>`}

    <div class="footer">
      <span class="footer-left">&#x1F6E1; Escrow-protected · Secured by TradeNXT&#x2122;</span>
      <span class="footer-right">${payment.paymentNumber}</span>
    </div>
  </div>
</body>
</html>`

    const iframe = document.createElement('iframe')
    iframe.style.cssText = 'position:fixed;top:0;left:0;width:0;height:0;border:none;visibility:hidden;'
    document.body.appendChild(iframe)
    const doc = iframe.contentDocument || iframe.contentWindow?.document
    if (!doc) { document.body.removeChild(iframe); return }
    doc.open()
    doc.write(html)
    doc.close()
    setTimeout(() => {
      iframe.contentWindow?.focus()
      iframe.contentWindow?.print()
      setTimeout(() => document.body.removeChild(iframe), 500)
    }, 300)
  }

  if (loading) return (
    <div className="flex justify-center py-24"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600" /></div>
  )
  if (!payment) return (
    <div className="text-center py-24 text-gray-500">Payment not found. <button onClick={() => navigate('/payments')} className="text-primary-600 font-semibold hover:underline">Back</button></div>
  )

  const cfg        = STATUS_CONFIG[payment.status] ?? STATUS_CONFIG['pending']
  const StatusIcon = cfg.icon
  const inv        = payment.consolidatedInvoiceId
  const client     = payment.customerId
  const branch     = payment.branchId
  const orders     = payment.orderIds || []
  const isPaid     = payment.status === 'paid'
  const isOverdue  = payment.status === 'overdue'
  const daysDiff   = payment.dueDate ? Math.floor((Date.now() - new Date(payment.dueDate).getTime()) / 86400000) : 0

  const gstRate    = payment.tradeNxtPrice > 0 ? Math.round((payment.gstAmount / payment.tradeNxtPrice) * 100) : 18

  return (
    <div className="space-y-4 receipt-print-root">

      {/* Action bar — hidden on print */}
      <div className="flex items-center justify-between print:hidden">
        <button onClick={() => navigate('/payments')} className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 font-medium transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back to Payments
        </button>
        <div className="flex items-center gap-3">
          <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full border ${cfg.badge}`}>
            <StatusIcon className="w-3.5 h-3.5" /> {cfg.label}
          </span>
          {!isPaid && (
            <button
              onClick={() => setShowProof(true)}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-black text-sm font-semibold rounded-xl hover:bg-green-700 transition-colors shadow-sm"
            >
              <CheckCircle2 className="w-4 h-4" /> Mark as Paid
            </button>
          )}
          <button
            onClick={() => handlePrint()}
            className="flex items-center gap-2 px-4 py-2 bg-gray-800 text-white text-sm font-semibold rounded-xl hover:bg-gray-900 transition-colors shadow-sm"
          >
            <Printer className="w-4 h-4" /> Print / Save PDF
          </button>
        </div>
      </div>

      {/* ── Receipt Document ── */}
      <div className="bg-white shadow-xl rounded-2xl overflow-hidden border border-gray-200 print:shadow-none print:border-0 print:rounded-none max-w-4xl mx-auto receipt-card">

        {/* Status banner */}
        <div className={`${cfg.bg} border-b border-gray-200 px-8 py-3 flex items-center justify-between print:py-2`}>
          <div className="flex items-center gap-2">
            <StatusIcon className={`w-4 h-4 ${cfg.color}`} />
            <span className={`text-sm font-semibold ${cfg.color}`}>{cfg.label}</span>
            {isOverdue && daysDiff > 0 && (
              <span className="ml-2 text-xs font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-600">{daysDiff} days overdue</span>
            )}
          </div>
          {isPaid && payment.paidAt && (
            <span className="text-xs text-emerald-600 font-medium">Paid on {fmt(payment.paidAt)}</span>
          )}
          {isPaid && payment.paymentReference && (
            <span className="text-xs text-gray-500 font-mono">Ref: {payment.paymentReference}</span>
          )}
        </div>

        <div className="px-8 py-8 print:px-6 print:py-6 space-y-8">

          {/* Header — Company + Receipt title */}
          <div className="flex items-start justify-between gap-6">
            <div>
              <p className="text-xs font-bold text-primary-600 uppercase tracking-widest mb-1">Payment Receipt</p>
              <h1 className="text-2xl font-black text-gray-900 leading-tight">{COMPANY.name}</h1>
              <p className="text-xs text-gray-500 mt-1">{COMPANY.address}</p>
              <p className="text-xs text-gray-500">{COMPANY.address2}</p>
              <div className="flex flex-wrap gap-x-4 gap-y-0.5 mt-2">
                <span className="text-xs text-gray-500">GSTIN: <span className="font-semibold text-gray-700">{COMPANY.gstin}</span></span>
                <span className="text-xs text-gray-500">✉ {COMPANY.email}</span>
                <span className="text-xs text-gray-500">☎ {COMPANY.phone}</span>
              </div>
            </div>
            <div className="text-right flex-shrink-0">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-gray-100 rounded-xl mb-3">
                <Hash className="w-3.5 h-3.5 text-gray-500" />
                <span className="text-sm font-black text-gray-900 tracking-wide">{payment.paymentNumber}</span>
              </div>
              <div className="space-y-1">
                {inv?.invoiceDate && (
                  <p className="text-xs text-gray-500">Invoice Date: <span className="font-semibold text-gray-700">{fmt(inv.invoiceDate)}</span></p>
                )}
                {payment.dueDate && (
                  <p className={`text-xs ${isOverdue ? 'text-red-600 font-bold' : 'text-gray-500'}`}>
                    Due Date: <span className="font-semibold">{fmt(payment.dueDate)}</span>
                  </p>
                )}
                {inv?.paymentTerms && (
                  <p className="text-xs text-gray-500">Terms: <span className="font-semibold text-violet-700">{inv.paymentTerms}</span></p>
                )}
              </div>
            </div>
          </div>

          {/* Divider */}
          <div className="border-t-2 border-dashed border-gray-200" />

          {/* Bill To + Invoice Ref */}
          <div className="grid grid-cols-2 gap-8">
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                <Building2 className="w-3 h-3" /> Bill To
              </p>
              <p className="text-sm font-bold text-gray-900">{client?.companyName || '—'}</p>
              {branch && branch.companyName !== client?.companyName && (
                <p className="text-xs text-gray-600 mt-0.5">{branch.companyName || branch.branchName}</p>
              )}
              {client?.customerCode && (
                <p className="text-xs text-gray-400 mt-0.5">Code: {client.customerCode}</p>
              )}
              {client?.gstin && (
                <p className="text-xs text-gray-500 mt-1">GSTIN: <span className="font-semibold">{client.gstin}</span></p>
              )}
              {(client?.addresses?.billing || branch?.billToAddress) && (() => {
                const addr = branch?.billToAddress || client?.addresses?.billing
                return (
                  <div className="flex items-start gap-1 mt-1.5">
                    <MapPin className="w-3 h-3 text-gray-400 mt-0.5 flex-shrink-0" />
                    <p className="text-xs text-gray-500 leading-relaxed">
                      {addr.addressLine1 || addr.street}{addr.city ? `, ${addr.city}` : ''}{addr.state ? `, ${addr.state}` : ''}{addr.pincode ? ` - ${addr.pincode}` : ''}
                    </p>
                  </div>
                )
              })()}
            </div>
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                <Layers className="w-3 h-3" /> Consolidated Invoice
              </p>
              {inv ? (
                <div className="space-y-1">
                  <p className="text-sm font-bold text-amber-700">{inv.invoiceNumber}</p>
                  <p className="text-xs text-gray-500">{orders.length} order{orders.length !== 1 ? 's' : ''} in this billing cycle</p>
                  {inv.invoiceDate && <p className="text-xs text-gray-400">Issued: {fmt(inv.invoiceDate)}</p>}
                </div>
              ) : <p className="text-xs text-gray-400">—</p>}

            </div>
          </div>

          {/* Divider */}
          <div className="border-t border-gray-100" />

          {/* Financial Summary — bill-style */}
          <div>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-4">Charge Summary</p>
            <div className="rounded-xl border border-gray-200 overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Description</th>
                    <th className="text-right px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  <tr>
                    <td className="px-5 py-3.5">
                      <p className="text-sm font-semibold text-gray-900">Procurement Services</p>
                      <p className="text-xs text-gray-400 mt-0.5">{orders.length} order{orders.length !== 1 ? 's' : ''} · Consolidated billing cycle</p>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <p className="text-sm font-semibold text-gray-900">{formatCurrency(payment.tradeNxtPrice)}</p>
                    </td>
                  </tr>
                  <tr className="bg-gray-50/50">
                    <td className="px-5 py-3">
                      <p className="text-xs text-gray-600">GST @ {gstRate}%</p>
                      <p className="text-[10px] text-gray-400">CGST {gstRate / 2}% + SGST {gstRate / 2}%</p>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <p className="text-xs text-gray-600">{formatCurrency(payment.gstAmount)}</p>
                    </td>
                  </tr>
                </tbody>
                <tfoot>
                  <tr className="bg-gray-900 text-white">
                    <td className="px-5 py-4">
                      <p className="text-sm font-bold uppercase tracking-wide">Total Amount Due</p>
                      <p className="text-[10px] text-gray-400 mt-0.5">Inclusive of all taxes</p>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <p className="text-xl font-black">{formatCurrency(payment.totalDue)}</p>
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Payment info / Bank details */}
          {!isPaid && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-5 py-4">
              <p className="text-xs font-bold text-amber-700 uppercase tracking-wide mb-2 flex items-center gap-1.5">
                <CreditCard className="w-3.5 h-3.5" /> Payment Instructions
              </p>
              <p className="text-xs text-amber-800">{COMPANY.bank}</p>
              <p className="text-xs text-amber-700 mt-1">Please use <span className="font-bold">{payment.paymentNumber}</span> as the payment reference.</p>
            </div>
          )}

          {isPaid && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-4 flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
              <div>
                <p className="text-sm font-bold text-emerald-800">Payment Confirmed</p>
                {payment.paidAt && <p className="text-xs text-emerald-600 mt-0.5">Received on {fmt(payment.paidAt)}{payment.paymentReference ? ` · Ref: ${payment.paymentReference}` : ''}</p>}
              </div>
            </div>
          )}

          {/* Footer */}
          <div className="border-t border-dashed border-gray-200 pt-5">
            <div className="flex items-center gap-1.5 text-xs text-gray-400">
              <Shield className="w-3.5 h-3.5 text-emerald-500" />
              Escrow-protected · Secured by TradeNXT™
            </div>
          </div>

        </div>
      </div>

      {/* Pay action — below receipt, screen only */}
      {!isPaid && (
        <div className="max-w-4xl mx-auto print:hidden">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm px-8 py-5 flex items-center justify-between">
            <div>
              <p className="text-sm font-bold text-gray-900">Ready to mark as received?</p>
              <p className="text-xs text-gray-500 mt-0.5">This will update the payment status and mark the consolidated invoice as paid.</p>
            </div>
            <button
              onClick={() => setShowProof(true)}
              className="flex items-center gap-2 px-6 py-3 bg-green-600 text-black font-bold rounded-xl hover:bg-green-700 transition-colors shadow-md text-sm"
            >
              <CheckCircle2 className="w-4 h-4" /> Mark Payment Received
            </button>
          </div>
        </div>
      )}

      {showProof && payment && (
        <ProofOfPaymentModal
          paymentId={payment._id}
          invoiceNumber={payment.consolidatedInvoiceId?.invoiceNumber || payment.paymentNumber}
          amount={payment.totalDue}
          onClose={() => setShowProof(false)}
          onSuccess={() => { setShowProof(false); refetchPayment(); }}
        />
      )}

    </div>
  )
}
