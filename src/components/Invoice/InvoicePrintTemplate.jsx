// InvoicePrintTemplate.jsx — matches reference invoice design exactly

function fmtCur(n) {
  if (n == null || isNaN(n)) return '—';
  return '₹' + new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
}

function fmtDate(d) {
  if (!d) return '—';
  try { return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' }); }
  catch { return '—'; }
}

function numToWords(n) {
  if (!n || isNaN(n)) return 'Indian Rupee Zero Only';
  const ones = ['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'];
  const tens = ['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];
  const two = x => x < 20 ? ones[x] : tens[Math.floor(x/10)] + (x%10 ? ' '+ones[x%10] : '');
  const three = x => x>=100 ? ones[Math.floor(x/100)]+' Hundred'+(x%100?' '+two(x%100):'') : two(x);
  const r = Math.round(n*100)/100, ru = Math.floor(r), ps = Math.round((r-ru)*100);
  let w = '';
  if (Math.floor(ru/10000000)) w += three(Math.floor(ru/10000000))+' Crore ';
  if (Math.floor((ru%10000000)/100000)) w += three(Math.floor((ru%10000000)/100000))+' Lakh ';
  if (Math.floor((ru%100000)/1000)) w += three(Math.floor((ru%100000)/1000))+' Thousand ';
  if (ru%1000) w += three(ru%1000);
  w = w.trim();
  if (ps > 0) w += ' and '+two(ps)+' Paise';
  return 'Indian Rupee ' + w + ' Only';
}

function AddrBlock({ label, addr }) {
  if (!addr) return null;
  const isLeft = label === 'Bill To';
  return (
    <div style={{ flex: 1, padding: '8px 12px', borderRight: isLeft ? '1px solid #b0b0b0' : 'none' }}>
      <div style={{ fontSize: 9.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.6px', color: '#666', marginBottom: 4 }}>{label}</div>
      {addr.name && <div style={{ fontWeight: 700, fontSize: 11, color: '#1a5fa8', marginBottom: 2 }}>{addr.name}</div>}
      {addr.floor    && <div style={{ fontSize: 10.5 }}>{addr.floor}</div>}
      {addr.building && <div style={{ fontSize: 10.5 }}>{addr.building}</div>}
      {addr.premises && <div style={{ fontSize: 10.5 }}>{addr.premises}</div>}
      {addr.street   && <div style={{ fontSize: 10.5 }}>{addr.street}</div>}
      {(addr.city || addr.state || addr.pincode) && (
        <div style={{ fontSize: 10.5 }}>{[addr.city, addr.state, addr.pincode].filter(Boolean).join(', ')}</div>
      )}
      {addr.country  && <div style={{ fontSize: 10.5 }}>{addr.country}</div>}
      {addr.gstin    && <div style={{ fontSize: 10, marginTop: 3 }}><span style={{ fontWeight: 600 }}>GSTIN: </span>{addr.gstin}</div>}
    </div>
  );
}

export default function InvoicePrintTemplate({ invoice, company }) {
  if (!invoice || !company) return null;

  const items       = invoice.items || [];
  const shipAddr    = invoice.shippingAddress || invoice.billingAddress;
  const amountPaid  = invoice.amountPaid || 0;
  const grandTotal  = invoice.total || 0;
  const balanceDue  = grandTotal - amountPaid;
  const showRounding = invoice.rounding != null && invoice.rounding !== 0;
  const isCombined  = invoice.invoiceType === 'combined';

  const border   = '1px solid #b0b0b0';
  const cellBase = { border, padding: '5px 8px', fontSize: 10.5, verticalAlign: 'top' };
  const thBase   = { ...cellBase, background: '#e8e8e8', fontWeight: 700, fontSize: 10, textAlign: 'center', padding: '6px 8px' };

  return (
    <>
      <style>{`
        #inv-root { display: none; }
        @media print {
          body > *:not(#inv-root) { display: none !important; }
          #inv-root { display: block !important; }
          @page { size: A4; margin: 10mm 12mm; }
        }
        .invoice-screen-preview #inv-root { display: block; }
      `}</style>

      <div id="inv-root" style={{ fontFamily: 'Arial, Helvetica, sans-serif', fontSize: 11, color: '#222', background: '#fff', maxWidth: 800 }}>

        {/* ══ 1. HEADER — Logo left · TAX INVOICE right ══════════════════ */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', border, padding: '12px 16px' }}>
          {/* Left: logo + company details */}
          <div style={{ maxWidth: '62%' }}>
            {company.logoUrl && (
              <img src={company.logoUrl} alt="logo" style={{ height: 52, marginBottom: 8, objectFit: 'contain' }} />
            )}
            <div style={{ fontWeight: 700, fontSize: 13.5, color: '#1a5fa8', marginBottom: 2 }}>{company.name}</div>
            {company.address  && <div style={{ fontSize: 10.5, lineHeight: 1.5 }}>{company.address}</div>}
            {company.address2 && <div style={{ fontSize: 10.5, lineHeight: 1.5 }}>{company.address2}</div>}
            {company.gstin    && <div style={{ fontSize: 10.5, marginTop: 2 }}><span style={{ fontWeight: 600 }}>GSTIN: </span>{company.gstin}</div>}
            {company.phone    && <div style={{ fontSize: 10.5 }}><span style={{ fontWeight: 600 }}>Phone: </span>{company.phone}</div>}
            {company.email    && <div style={{ fontSize: 10.5 }}><span style={{ fontWeight: 600 }}>Email: </span>{company.email}</div>}
            {company.website  && <div style={{ fontSize: 10.5 }}><span style={{ fontWeight: 600 }}>Web: </span>{company.website}</div>}
          </div>
          {/* Right: TAX INVOICE big text */}
          <div style={{ textAlign: 'right', paddingTop: 4 }}>
            <div style={{ fontSize: 28, fontWeight: 700, color: '#111', letterSpacing: '1px', lineHeight: 1 }}>TAX INVOICE</div>
          </div>
        </div>

        {/* ══ 2. INVOICE META — left fields · Place of Supply right ══════ */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', border, borderTop: 'none', padding: '8px 16px' }}>
          <table style={{ borderCollapse: 'collapse', fontSize: 10.5 }}>
            <tbody>
              {[
                ['Tax Invoice #',    invoice.invoiceNumber],
                ['Tax Invoice Date', fmtDate(invoice.invoiceDate)],
                ['Terms',            invoice.paymentTerms || 'Custom'],
                ['Due Date',         fmtDate(invoice.dueDate)],
                invoice.poNumber ? ['P.O. #', invoice.poNumber] : null,
              ].filter(Boolean).map(([lbl, val]) => (
                <tr key={lbl}>
                  <td style={{ paddingRight: 12, fontWeight: 600, paddingBottom: 2, whiteSpace: 'nowrap', color: '#444' }}>{lbl}:</td>
                  <td style={{ paddingBottom: 2, fontWeight: 500 }}>{val || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {invoice.placeOfSupply && (
            <div style={{ fontSize: 10.5, textAlign: 'right' }}>
              <span style={{ fontWeight: 600 }}>Place Of Supply: </span>{invoice.placeOfSupply}
            </div>
          )}
        </div>

        {/* ══ 3. BILL TO / SHIP TO ════════════════════════════════════════ */}
        <div style={{ display: 'flex', border, borderTop: 'none' }}>
          <AddrBlock label="Bill To"  addr={invoice.billingAddress} />
          <AddrBlock label="Ship To"  addr={shipAddr} />
        </div>

        {/* ══ 4. SUBJECT (optional) ═══════════════════════════════════════ */}
        {invoice.subject && (
          <div style={{ border, borderTop: 'none', padding: '5px 14px', fontSize: 10.5 }}>
            <span style={{ fontWeight: 700 }}>Subject: </span>{invoice.subject}
          </div>
        )}

        {/* ══ 5. DC LIST for combined invoice ════════════════════════════ */}
        {isCombined && invoice.challanIds?.length > 0 && (
          <div style={{ border, borderTop: 'none', padding: '5px 14px', fontSize: 10.5 }}>
            <span style={{ fontWeight: 700 }}>Delivery Challans: </span>{invoice.challanIds.join(', ')}
          </div>
        )}

        {/* ══ 6. LINE ITEMS TABLE ══════════════════════════════════════════ */}
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={{ ...thBase, width: '4%',  borderTop: 'none' }}>#</th>
              <th style={{ ...thBase, width: '34%', textAlign: 'left', borderTop: 'none' }}>Item Code &amp; Item Description</th>
              <th style={{ ...thBase, width: '6%',  borderTop: 'none' }}>Qty</th>
              <th style={{ ...thBase, width: '12%', borderTop: 'none' }}>Rate</th>
              <th style={{ ...thBase, width: '6%',  borderTop: 'none' }}>CGST %</th>
              <th style={{ ...thBase, width: '10%', borderTop: 'none' }}>CGST Amt</th>
              <th style={{ ...thBase, width: '6%',  borderTop: 'none' }}>SGST %</th>
              <th style={{ ...thBase, width: '10%', borderTop: 'none' }}>SGST Amt</th>
              <th style={{ ...thBase, width: '12%', borderTop: 'none' }}>Amount</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={9} style={{ ...cellBase, textAlign: 'center', color: '#999', fontStyle: 'italic' }}>No items</td>
              </tr>
            ) : items.map((item, i) => {
              const rate     = item.rate ?? item.unitPrice ?? 0;
              const cgstR    = item.cgstRate  ?? 9;
              const sgstR    = item.sgstRate  ?? 9;
              const cgstAmt  = item.cgstAmount  ?? (rate * item.quantity * cgstR  / 100);
              const sgstAmt  = item.sgstAmount  ?? (rate * item.quantity * sgstR  / 100);
              const amount   = item.amount ?? item.totalAmount ?? (rate * item.quantity);
              return (
                <tr key={i} style={{ background: i % 2 === 0 ? '#fff' : '#fafafa' }}>
                  <td style={{ ...cellBase, textAlign: 'center' }}>{i + 1}</td>
                  <td style={{ ...cellBase }}>
                    {item.itemCode && <div style={{ fontSize: 9.5, color: '#888' }}>Item Code: {item.itemCode}</div>}
                    <div style={{ fontWeight: 600 }}>{item.description || item.name}</div>
                    {(item.sac || item.hsnCode) && (
                      <div style={{ fontSize: 9.5, color: '#555', marginTop: 2 }}>
                        <span style={{ fontWeight: 600 }}>HSN/SAC: </span>{item.sac || item.hsnCode}
                      </div>
                    )}
                  </td>
                  <td style={{ ...cellBase, textAlign: 'center' }}>{item.quantity}</td>
                  <td style={{ ...cellBase, textAlign: 'right' }}>{fmtCur(rate)}</td>
                  <td style={{ ...cellBase, textAlign: 'center' }}>{cgstR}%</td>
                  <td style={{ ...cellBase, textAlign: 'right' }}>{fmtCur(cgstAmt)}</td>
                  <td style={{ ...cellBase, textAlign: 'center' }}>{sgstR}%</td>
                  <td style={{ ...cellBase, textAlign: 'right' }}>{fmtCur(sgstAmt)}</td>
                  <td style={{ ...cellBase, textAlign: 'right', fontWeight: 600 }}>{fmtCur(amount)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {/* ══ 7. FOOTER — two columns ═════════════════════════════════════ */}
        <div style={{ display: 'flex', border, borderTop: 'none', minHeight: 160 }}>

          {/* ── LEFT: amount-in-words · notes · bank · terms ─────────── */}
          <div style={{ flex: 1, borderRight: border, padding: '10px 14px', fontSize: 10.5 }}>

            {/* Amount in words */}
            <div style={{ fontStyle: 'italic', fontWeight: 600, marginBottom: 10, fontSize: 10.5, color: '#333' }}>
              {numToWords(grandTotal)}
            </div>

            {/* Notes */}
            {invoice.notes && (
              <div style={{ marginBottom: 10 }}>
                <div style={{ fontWeight: 700, fontSize: 10, marginBottom: 2 }}>Notes:</div>
                <div style={{ fontSize: 10, color: '#444', whiteSpace: 'pre-wrap' }}>{invoice.notes}</div>
              </div>
            )}

            {/* Bank details */}
            {company.bankDetails && (
              <div style={{ marginBottom: 10 }}>
                <table style={{ borderCollapse: 'collapse' }}>
                  <tbody>
                    {[
                      ['Account Name',   company.bankDetails.accountName],
                      ['Bank Name',      company.bankDetails.bankName],
                      ['Account Number', company.bankDetails.accountNumber],
                      ['IFSC',           company.bankDetails.ifsc],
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

            {/* Terms & Conditions */}
            {company.termsAndConditions?.length > 0 && (
              <div>
                <div style={{ fontWeight: 700, fontSize: 10, marginBottom: 3 }}>Terms &amp; Conditions:</div>
                {company.termsAndConditions.map((t, i) => (
                  <div key={i} style={{ fontSize: 10, color: '#444', marginBottom: 2 }}>{i + 1}. {t}</div>
                ))}
              </div>
            )}
          </div>

          {/* ── RIGHT: totals · signature ────────────────────────────── */}
          <div style={{ width: 260, padding: '10px 14px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>

            {/* Totals table */}
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 10.5 }}>
              <tbody>
                {/* Sub Total */}
                <tr>
                  <td style={{ padding: '3px 4px', color: '#444' }}>Sub Total</td>
                  <td style={{ padding: '3px 4px', textAlign: 'right' }}>{fmtCur(invoice.subtotal ?? 0)}</td>
                </tr>
                {/* CGST */}
                <tr>
                  <td style={{ padding: '3px 4px', color: '#444' }}>CGST @ {invoice.cgstRate ?? 9}%</td>
                  <td style={{ padding: '3px 4px', textAlign: 'right' }}>{fmtCur(invoice.cgstTotal ?? 0)}</td>
                </tr>
                {/* SGST */}
                <tr>
                  <td style={{ padding: '3px 4px', color: '#444' }}>SGST @ {invoice.sgstRate ?? 9}%</td>
                  <td style={{ padding: '3px 4px', textAlign: 'right' }}>{fmtCur(invoice.sgstTotal ?? 0)}</td>
                </tr>
                {/* Rounding */}
                {showRounding && (
                  <tr>
                    <td style={{ padding: '3px 4px', color: '#444' }}>Rounding</td>
                    <td style={{ padding: '3px 4px', textAlign: 'right' }}>{fmtCur(invoice.rounding)}</td>
                  </tr>
                )}
                {/* Grand Total — double top+bottom border, bold */}
                <tr>
                  <td style={{ padding: '6px 4px', fontWeight: 700, fontSize: 12, borderTop: '2px solid #444', borderBottom: '2px solid #444' }}>Grand Total</td>
                  <td style={{ padding: '6px 4px', textAlign: 'right', fontWeight: 700, fontSize: 12, borderTop: '2px solid #444', borderBottom: '2px solid #444' }}>{fmtCur(grandTotal)}</td>
                </tr>
                {/* Payment Made */}
                {amountPaid > 0 && (
                  <tr>
                    <td style={{ padding: '3px 4px', color: '#444' }}>Payment Made (–)</td>
                    <td style={{ padding: '3px 4px', textAlign: 'right', color: '#444' }}>{fmtCur(amountPaid)}</td>
                  </tr>
                )}
                {/* Balance Due — bold gray background */}
                <tr>
                  <td style={{ padding: '5px 4px', fontWeight: 700, background: '#f0f0f0', fontSize: 11 }}>Balance Due</td>
                  <td style={{ padding: '5px 4px', textAlign: 'right', fontWeight: 700, background: '#f0f0f0', fontSize: 11 }}>{fmtCur(balanceDue)}</td>
                </tr>
              </tbody>
            </table>

            {/* Authorized Signature block */}
            <div style={{ textAlign: 'center', marginTop: 16, borderTop: border, paddingTop: 10 }}>
              {company.signatureUrl && (
                <img src={company.signatureUrl} alt="Signature" style={{ height: 60, marginBottom: 6, objectFit: 'contain', maxWidth: '100%' }} />
              )}
              <div style={{ fontSize: 10.5, fontWeight: 700, color: '#222' }}>Authorized Signature</div>
              {company.directorName && (
                <div style={{ fontSize: 10, color: '#555', marginTop: 2 }}>Director – {company.directorName}</div>
              )}
            </div>
          </div>
        </div>

      </div>
    </>
  );
}

// ── Sub-components removed — inlined above for clarity ─────────────
