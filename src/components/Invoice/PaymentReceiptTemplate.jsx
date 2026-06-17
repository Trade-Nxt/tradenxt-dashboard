// PaymentReceiptTemplate.jsx — print-ready payment receipt for a billing cycle

import companyConfig from '@/constants/companyConfig'
import signatureImg from '@/assets/signature.png'

function fmtCur(n) {
  if (n == null || isNaN(n)) return '—';
  return '₹' + new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
}

function fmtDate(d) {
  if (!d) return '—';
  try { return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' }); }
  catch { return '—'; }
}

export default function PaymentReceiptTemplate({ cycle, invoices, company }) {
  if (!cycle) return null;
  const co = company || companyConfig;
  const border = '1px solid #b0b0b0';
  const cellBase = { border, padding: '5px 8px', fontSize: 10.5, verticalAlign: 'top' };
  const thBase = { ...cellBase, background: '#e8e8e8', fontWeight: 700, fontSize: 10, textAlign: 'center', padding: '6px 8px' };

  // Flatten all items from all invoices
  const allItems = (invoices || []).flatMap((inv, invIdx) =>
    (inv.items || []).map(item => ({ ...item, orderNumber: inv.orderId?.orderNumber || `Invoice ${invIdx + 1}`, invoiceNumber: inv.invoiceNumber }))
  );

  const totalAmount = cycle.totalAmount || 0;

  return (
    <>
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          #payment-receipt-root, #payment-receipt-root * { visibility: visible !important; }
          #payment-receipt-root { position: absolute; left: 0; top: 0; width: 100%; }
          @page { size: A4; margin: 10mm 12mm; }
        }
      `}</style>

      <div id="payment-receipt-root" style={{ fontFamily: 'Arial, Helvetica, sans-serif', fontSize: 11, color: '#222', background: '#fff', width: '100%' }}>

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', border, padding: '12px 16px' }}>
          <div style={{ maxWidth: '62%' }}>
            {co.logoUrl && <img src={co.logoUrl} alt="logo" style={{ height: 52, marginBottom: 8, objectFit: 'contain' }} />}
            <div style={{ fontWeight: 700, fontSize: 13.5, color: '#1a5fa8', marginBottom: 2 }}>{co.name}</div>
            {co.address && <div style={{ fontSize: 10.5, lineHeight: 1.5 }}>{co.address}</div>}
            {co.gstin && <div style={{ fontSize: 10.5, marginTop: 2 }}><span style={{ fontWeight: 600 }}>GSTIN: </span>{co.gstin}</div>}
            {co.phone && <div style={{ fontSize: 10.5 }}><span style={{ fontWeight: 600 }}>Phone: </span>{co.phone}</div>}
            {co.email && <div style={{ fontSize: 10.5 }}><span style={{ fontWeight: 600 }}>Email: </span>{co.email}</div>}
          </div>
          <div style={{ textAlign: 'right', paddingTop: 4 }}>
            <div style={{ fontSize: 24, fontWeight: 700, color: '#111', letterSpacing: '1px', lineHeight: 1 }}>PAYMENT RECEIPT</div>
          </div>
        </div>

        {/* Meta */}
        <div style={{ border, borderTop: 'none', padding: '8px 16px' }}>
          <table style={{ borderCollapse: 'collapse', fontSize: 10.5 }}>
            <tbody>
              {[
                ['Client', cycle.customerId?.companyName || '—'],
                ['Vendor', cycle.vendorId?.companyName || '—'],
                ['Payment Terms', cycle.paymentTerms],
                ['Billing Period', `${fmtDate(cycle.cycleStart)} — ${fmtDate(cycle.cycleEnd)}`],
                ['Due Date', fmtDate(cycle.dueDate)],
                ['Status', cycle.status?.toUpperCase()],
                ['Invoices Covered', `${(invoices || []).length} invoice(s)`],
              ].map(([lbl, val]) => (
                <tr key={lbl}>
                  <td style={{ paddingRight: 12, fontWeight: 600, paddingBottom: 2, whiteSpace: 'nowrap', color: '#444' }}>{lbl}:</td>
                  <td style={{ paddingBottom: 2, fontWeight: 500 }}>{val}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Invoice Summary */}
        <div style={{ border, borderTop: 'none', padding: '6px 16px', background: '#f9f9f9' }}>
          <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#666', marginBottom: 4 }}>Invoices in this Payment</div>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 10.5 }}>
            <thead>
              <tr>
                <th style={{ ...thBase, textAlign: 'left', width: '30%' }}>Invoice #</th>
                <th style={{ ...thBase, textAlign: 'left', width: '30%' }}>Order #</th>
                <th style={{ ...thBase, width: '20%' }}>Date</th>
                <th style={{ ...thBase, width: '20%', textAlign: 'right' }}>Amount</th>
              </tr>
            </thead>
            <tbody>
              {(invoices || []).map((inv, i) => (
                <tr key={i} style={{ background: i % 2 === 0 ? '#fff' : '#fafafa' }}>
                  <td style={{ ...cellBase }}>{inv.invoiceNumber}</td>
                  <td style={{ ...cellBase }}>{inv.orderId?.orderNumber || '—'}</td>
                  <td style={{ ...cellBase, textAlign: 'center' }}>{fmtDate(inv.invoiceDate)}</td>
                  <td style={{ ...cellBase, textAlign: 'right', fontWeight: 600 }}>{fmtCur(inv.totals?.grandTotal || inv.amount || 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Line Items */}
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={{ ...thBase, width: '4%', borderTop: 'none' }}>#</th>
              <th style={{ ...thBase, width: '22%', textAlign: 'left', borderTop: 'none' }}>Order</th>
              <th style={{ ...thBase, width: '26%', textAlign: 'left', borderTop: 'none' }}>Item</th>
              <th style={{ ...thBase, width: '8%', borderTop: 'none' }}>Qty</th>
              <th style={{ ...thBase, width: '12%', borderTop: 'none' }}>Rate</th>
              <th style={{ ...thBase, width: '8%', borderTop: 'none' }}>GST %</th>
              <th style={{ ...thBase, width: '10%', borderTop: 'none' }}>GST Amt</th>
              <th style={{ ...thBase, width: '12%', borderTop: 'none' }}>Amount</th>
            </tr>
          </thead>
          <tbody>
            {allItems.map((item, i) => (
              <tr key={i} style={{ background: i % 2 === 0 ? '#fff' : '#fafafa' }}>
                <td style={{ ...cellBase, textAlign: 'center' }}>{i + 1}</td>
                <td style={{ ...cellBase, fontSize: 9.5 }}>{item.orderNumber}</td>
                <td style={{ ...cellBase }}>
                  <div style={{ fontWeight: 600 }}>{item.name}</div>
                  {item.hsnCode && <div style={{ fontSize: 9, color: '#666' }}>HSN: {item.hsnCode}</div>}
                </td>
                <td style={{ ...cellBase, textAlign: 'center' }}>{item.quantity}</td>
                <td style={{ ...cellBase, textAlign: 'right' }}>{fmtCur(item.unitPrice)}</td>
                <td style={{ ...cellBase, textAlign: 'center' }}>{item.gstRate}%</td>
                <td style={{ ...cellBase, textAlign: 'right' }}>{fmtCur(item.gstAmount)}</td>
                <td style={{ ...cellBase, textAlign: 'right', fontWeight: 600 }}>{fmtCur(item.totalAmount)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Footer — Total */}
        <div style={{ display: 'flex', border, borderTop: 'none' }}>
          <div style={{ flex: 1, borderRight: border, padding: '10px 14px', fontSize: 10.5 }}>
            {co.bankDetails && (
              <div>
                <table style={{ borderCollapse: 'collapse' }}>
                  <tbody>
                    {[
                      ['Account Name', co.bankDetails.accountName],
                      ['Bank Name', co.bankDetails.bankName],
                      ['Account Number', co.bankDetails.accountNumber],
                      ['IFSC', co.bankDetails.ifsc],
                    ].map(([lbl, val]) => (
                      <tr key={lbl}>
                        <td style={{ border, padding: '3px 8px', background: '#f0f0f0', fontWeight: 600, fontSize: 10, whiteSpace: 'nowrap', width: 110 }}>{lbl}</td>
                        <td style={{ border, padding: '3px 8px', fontSize: 10 }}>{val || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          <div style={{ width: 260, padding: '10px 14px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 10.5 }}>
              <tbody>
                <tr>
                  <td style={{ padding: '6px 4px', fontWeight: 700, fontSize: 13, borderTop: '2px solid #444', borderBottom: '2px solid #444' }}>Total Payable</td>
                  <td style={{ padding: '6px 4px', textAlign: 'right', fontWeight: 700, fontSize: 13, borderTop: '2px solid #444', borderBottom: '2px solid #444' }}>{fmtCur(totalAmount)}</td>
                </tr>
              </tbody>
            </table>
            <div style={{ textAlign: 'center', marginTop: 16, borderTop: border, paddingTop: 10 }}>
              <img src={signatureImg} alt="Signature" style={{ height: 50, marginBottom: 6, objectFit: 'contain', maxWidth: '100%' }} />
              <div style={{ fontSize: 10.5, fontWeight: 700, color: '#222' }}>Authorized Signature</div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
