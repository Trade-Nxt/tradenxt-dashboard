import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { invoiceService } from '@/services/invoiceService';

const CO = {
  name: 'ProcurAI Technologies Pvt. Ltd.',
  address: 'Easy Works, #349-354, 3rd Floor, JMD Megapolis,',
  address2: 'Sohna Road, Sector 48, Gurgaon, Haryana 122018, India',
  gstin: '06AAQCP0348B1ZM',
  phone: '8884020208',
  email: 'hello@procurai.tech',
  website: 'www.procurai.tech',
  directorName: 'Niladri Talukdar',
  bank: { holder: 'ProcurAI Technologies Pvt. Ltd.', name: 'ICICI Bank', account: '589405000247', ifsc: 'ICIC0005894' },
  terms: [
    'Payment Term: 100% within 30 Days from the Event Completion Date.',
    'Advance received is subject to TDS deduction as per applicable tax laws.',
  ],
};

function cur(n: any) {
  if (n == null || isNaN(n)) return '—';
  return '₹' + new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
}
function dt(d: string) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' });
}
function words(n: number): string {
  if (!n || isNaN(n)) return 'Indian Rupee Zero Only';
  const o = ['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'];
  const t = ['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];
  const two = (x: number) => x < 20 ? o[x] : t[Math.floor(x/10)] + (x%10 ? ' '+o[x%10] : '');
  const thr = (x: number) => x >= 100 ? o[Math.floor(x/100)]+' Hundred'+(x%100?' '+two(x%100):'') : two(x);
  const r = Math.round(n*100)/100, ru = Math.floor(r), ps = Math.round((r-ru)*100);
  let w = '';
  if (Math.floor(ru/10000000)) w += thr(Math.floor(ru/10000000))+' Crore ';
  if (Math.floor((ru%10000000)/100000)) w += thr(Math.floor((ru%10000000)/100000))+' Lakh ';
  if (Math.floor((ru%100000)/1000)) w += thr(Math.floor((ru%100000)/1000))+' Thousand ';
  if (ru%1000) w += thr(ru%1000);
  w = w.trim();
  if (ps > 0) w += ' and '+two(ps)+' Paise';
  return 'Indian Rupee '+w+' Only';
}

export default function InvoicePrintPage() {
  const { id } = useParams<{ id: string }>();
  const [inv, setInv] = useState<any>(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!id) return;
    invoiceService.getInvoiceById(id)
      .then(r => setInv(r.invoice))
      .catch(() => setErr('Failed to load invoice'));
  }, [id]);

  useEffect(() => {
    if (!inv) return;
    document.title = `Invoice ${inv.invoiceNumber}`;
  }, [inv]);

  if (err) return <div style={{ padding: 40, fontFamily: 'Arial', color: 'red' }}>{err}</div>;
  if (!inv) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', fontFamily: 'Arial', fontSize: 14, color: '#666' }}>
      Loading invoice…
    </div>
  );

  const items = inv.items || [];
  const subtotal   = inv.totals?.subtotal   ?? items.reduce((s: number, i: any) => s + (i.unitPrice * i.quantity), 0);
  const gstTotal   = inv.totals?.gstTotal   ?? items.reduce((s: number, i: any) => s + (i.gstAmount || 0), 0);
  const grandTotal = inv.totals?.grandTotal ?? inv.amount ?? 0;

  const rawBa = inv.billingAddress;
  const ent = rawBa?.addressLine1 ? null : (inv.branchId || inv.customerId);
  const ba = rawBa?.addressLine1
    ? { name: rawBa.gstTradeName || rawBa.branchName || '', street: rawBa.addressLine1, city: rawBa.city, state: rawBa.state, pincode: rawBa.pincode, country: rawBa.country || 'India', gstin: rawBa.gstin }
    : { name: ent?.gstTradeName || ent?.companyName || ent?.name || '', street: (ent?.billToAddress || inv.customerId?.addresses?.billing)?.addressLine1 || (ent?.billToAddress || inv.customerId?.addresses?.billing)?.street || '', city: (ent?.billToAddress || inv.customerId?.addresses?.billing)?.city || '', state: (ent?.billToAddress || inv.customerId?.addresses?.billing)?.state || '', pincode: (ent?.billToAddress || inv.customerId?.addresses?.billing)?.pincode || '', country: 'India', gstin: ent?.gstin || '' };

  const rawSa = inv.shippingAddress;
  const sa = rawSa?.addressLine1
    ? { name: '', street: rawSa.addressLine1, building: rawSa.addressLine2, city: rawSa.city, state: rawSa.state, pincode: rawSa.pincode, country: rawSa.country || 'India', gstin: '' }
    : ba;

  const isCons = inv.invoiceType === 'consolidated';
  const isComb = inv.invoiceType === 'combined';
  const challanNums = (inv.challans || []).map((c: any) => c.challanNumber).filter(Boolean);
  const orderNums   = (inv.orderIds || []).map((o: any) => o.orderNumber || o).filter(Boolean);

  const BD = '1px solid #b0b0b0';
  const cell: React.CSSProperties = { border: BD, padding: '5px 8px', fontSize: 10.5, verticalAlign: 'top' };
  const th: React.CSSProperties   = { border: BD, padding: '6px 8px', fontSize: 10, fontWeight: 700, background: '#e8e8e8', textAlign: 'center', verticalAlign: 'top' };

  return (
    <>
      <style>{`
        @media screen {
          html, body { margin: 0; padding: 0; background: #e5e7eb; font-family: Arial, sans-serif; }
          .no-print { display: flex; align-items: center; gap: 12px; padding: 12px 20px; background: #1e293b; position: sticky; top: 0; z-index: 100; }
          .no-print button { border: none; border-radius: 6px; padding: 8px 18px; font-size: 13px; font-weight: 600; cursor: pointer; font-family: Arial; }
          .btn-back  { background: #334155; color: #cbd5e1; }
          .btn-print { background: #1a5fa8; color: #fff; }
          .btn-back:hover  { background: #475569; }
          .btn-print:hover { background: #1549a0; }
          .inv-wrap { max-width: 800px; margin: 24px auto; background: #fff; padding: 20px; box-shadow: 0 4px 24px rgba(0,0,0,0.12); }
        }
        @media print {
          html, body { margin: 0 !important; padding: 0 !important; background: #fff !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .no-print { display: none !important; }
          .inv-wrap  { margin: 0 !important; padding: 0 !important; box-shadow: none !important; max-width: 100% !important; }
          @page { size: A4; margin: 10mm 12mm; }
        }
      `}</style>

      <div className="no-print">
        <button className="btn-back" onClick={() => window.history.back()}>← Back</button>
        <button className="btn-print" onClick={() => window.print()}>🖨 Print / Save PDF</button>
        <span style={{ color: '#94a3b8', fontSize: 13 }}>{inv.invoiceNumber}</span>
      </div>

      <div className="inv-wrap">

        {/* HEADER */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', border: BD, padding: '12px 16px' }}>
          <div style={{ maxWidth: '62%' }}>
            <div style={{ fontWeight: 700, fontSize: 15, color: '#1a5fa8', marginBottom: 4 }}>{CO.name}</div>
            <div style={{ fontSize: 10.5, lineHeight: 1.6 }}>{CO.address}</div>
            <div style={{ fontSize: 10.5, lineHeight: 1.6 }}>{CO.address2}</div>
            <div style={{ fontSize: 10.5, marginTop: 2 }}><strong>GSTIN:</strong> {CO.gstin}</div>
            <div style={{ fontSize: 10.5 }}><strong>Phone:</strong> {CO.phone} &nbsp;|&nbsp; <strong>Email:</strong> {CO.email}</div>
            <div style={{ fontSize: 10.5 }}><strong>Web:</strong> {CO.website}</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 26, fontWeight: 700, color: '#111', letterSpacing: 1, lineHeight: 1 }}>TAX INVOICE</div>
            {isCons && <div style={{ fontSize: 11, color: '#7c3aed', fontWeight: 600, marginTop: 4 }}>CONSOLIDATED</div>}
          </div>
        </div>

        {/* META */}
        <div style={{ display: 'flex', justifyContent: 'space-between', border: BD, borderTop: 'none', padding: '8px 16px' }}>
          <table style={{ borderCollapse: 'collapse', fontSize: 10.5 }}>
            <tbody>
              {([
                ['Tax Invoice #', inv.invoiceNumber],
                ['Invoice Date',  dt(inv.invoiceDate)],
                ['Payment Terms', inv.paymentTerms || 'Custom'],
                ['Due Date',      dt(inv.dueDate)],
                inv.placeOfSupply ? ['Place of Supply', inv.placeOfSupply] : null,
              ] as any[]).filter(Boolean).map(([l, v]: any) => (
                <tr key={l}>
                  <td style={{ paddingRight: 12, fontWeight: 600, paddingBottom: 2, whiteSpace: 'nowrap', color: '#444' }}>{l}:</td>
                  <td style={{ paddingBottom: 2 }}>{v || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {isCons && inv.billingPeriod?.startDate && (
            <div style={{ fontSize: 10.5, textAlign: 'right' }}>
              <div style={{ fontWeight: 600 }}>Billing Period</div>
              <div>{dt(inv.billingPeriod.startDate)} → {dt(inv.billingPeriod.endDate || inv.dueDate)}</div>
              {orderNums.length > 0 && <div style={{ marginTop: 4, color: '#666' }}>Orders: {orderNums.join(', ')}</div>}
            </div>
          )}
        </div>

        {/* BILL TO / SHIP TO */}
        <div style={{ display: 'flex', border: BD, borderTop: 'none' }}>
          {([['Bill To', ba], ['Ship To', sa]] as any[]).map(([label, addr]: any) => (
            <div key={label} style={{ flex: 1, padding: '8px 12px', borderRight: label === 'Bill To' ? BD : 'none' }}>
              <div style={{ fontSize: 9.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.6px', color: '#666', marginBottom: 4 }}>{label}</div>
              {addr?.name    && <div style={{ fontWeight: 700, fontSize: 11, color: '#1a5fa8', marginBottom: 2 }}>{addr.name}</div>}
              {addr?.street  && <div style={{ fontSize: 10.5 }}>{addr.street}</div>}
              {addr?.building && <div style={{ fontSize: 10.5 }}>{addr.building}</div>}
              {(addr?.city || addr?.state || addr?.pincode) && (
                <div style={{ fontSize: 10.5 }}>{[addr.city, addr.state, addr.pincode].filter(Boolean).join(', ')}</div>
              )}
              {addr?.country && <div style={{ fontSize: 10.5 }}>{addr.country}</div>}
              {addr?.gstin   && <div style={{ fontSize: 10, marginTop: 3 }}><strong>GSTIN:</strong> {addr.gstin}</div>}
            </div>
          ))}
        </div>

        {/* CHALLANS / SUBJECT */}
        {isComb && challanNums.length > 0 && (
          <div style={{ border: BD, borderTop: 'none', padding: '5px 14px', fontSize: 10.5 }}>
            <strong>Delivery Challans:</strong> {challanNums.join(', ')}
          </div>
        )}
        {inv.subject && (
          <div style={{ border: BD, borderTop: 'none', padding: '5px 14px', fontSize: 10.5 }}>
            <strong>Subject:</strong> {inv.subject}
          </div>
        )}

        {/* LINE ITEMS */}
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              {([['#','4%','center'],['Item & Description','34%','left'],['Qty','6%','center'],['Rate','12%','right'],['CGST%','6%','center'],['CGST Amt','10%','right'],['SGST%','6%','center'],['SGST Amt','10%','right'],['Amount','12%','right']] as any[]).map(([h,w,a]) => (
                <th key={h} style={{ ...th, width: w, textAlign: a, borderTop: 'none' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr><td colSpan={9} style={{ ...cell, textAlign: 'center', color: '#999', fontStyle: 'italic' }}>No items</td></tr>
            ) : items.map((item: any, i: number) => {
              const rate    = item.unitPrice ?? item.rate ?? 0;
              const cgstR   = item.cgstRate  ?? (item.gstRate != null ? item.gstRate / 2 : 9);
              const sgstR   = item.sgstRate  ?? (item.gstRate != null ? item.gstRate / 2 : 9);
              const cgstAmt = item.cgstAmount  ?? (rate * item.quantity * cgstR  / 100);
              const sgstAmt = item.sgstAmount  ?? (rate * item.quantity * sgstR  / 100);
              const amount  = item.totalAmount ?? item.amount ?? (rate * item.quantity);
              return (
                <tr key={i} style={{ background: i % 2 === 0 ? '#fff' : '#fafafa' }}>
                  <td style={{ ...cell, textAlign: 'center' }}>{i + 1}</td>
                  <td style={cell}>
                    {(item.sku || item.itemCode) && <div style={{ fontSize: 9.5, color: '#888' }}>Code: {item.sku || item.itemCode}</div>}
                    <div style={{ fontWeight: 600 }}>{item.name || item.description}</div>
                    {(item.hsnCode || item.sac) && <div style={{ fontSize: 9.5, color: '#555', marginTop: 2 }}><strong>HSN/SAC:</strong> {item.hsnCode || item.sac}</div>}
                  </td>
                  <td style={{ ...cell, textAlign: 'center' }}>{item.quantity}</td>
                  <td style={{ ...cell, textAlign: 'right' }}>{cur(rate)}</td>
                  <td style={{ ...cell, textAlign: 'center' }}>{cgstR}%</td>
                  <td style={{ ...cell, textAlign: 'right' }}>{cur(cgstAmt)}</td>
                  <td style={{ ...cell, textAlign: 'center' }}>{sgstR}%</td>
                  <td style={{ ...cell, textAlign: 'right' }}>{cur(sgstAmt)}</td>
                  <td style={{ ...cell, textAlign: 'right', fontWeight: 600 }}>{cur(amount)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {/* FOOTER */}
        <div style={{ display: 'flex', border: BD, borderTop: 'none', minHeight: 160 }}>
          <div style={{ flex: 1, borderRight: BD, padding: '10px 14px', fontSize: 10.5 }}>
            <div style={{ fontStyle: 'italic', fontWeight: 600, marginBottom: 10, color: '#333' }}>{words(grandTotal)}</div>
            {inv.notes && (
              <div style={{ marginBottom: 10 }}>
                <div style={{ fontWeight: 700, fontSize: 10, marginBottom: 2 }}>Notes:</div>
                <div style={{ fontSize: 10, color: '#444', whiteSpace: 'pre-wrap' }}>{inv.notes}</div>
              </div>
            )}
            <div style={{ marginBottom: 10 }}>
              <table style={{ borderCollapse: 'collapse' }}>
                <tbody>
                  {[['Account Name', CO.bank.holder], ['Bank Name', CO.bank.name], ['Account Number', CO.bank.account], ['IFSC', CO.bank.ifsc]].map(([l, v]) => (
                    <tr key={l}>
                      <td style={{ border: BD, padding: '3px 8px', background: '#f0f0f0', fontWeight: 600, fontSize: 10, whiteSpace: 'nowrap', width: 110 }}>{l}</td>
                      <td style={{ border: BD, padding: '3px 8px', fontSize: 10 }}>{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 10, marginBottom: 3 }}>Terms &amp; Conditions:</div>
              {CO.terms.map((t, i) => <div key={i} style={{ fontSize: 10, color: '#444', marginBottom: 2 }}>{i + 1}. {t}</div>)}
            </div>
          </div>
          <div style={{ width: 260, padding: '10px 14px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 10.5 }}>
              <tbody>
                <tr>
                  <td style={{ padding: '3px 4px', color: '#444' }}>Sub Total</td>
                  <td style={{ padding: '3px 4px', textAlign: 'right' }}>{cur(subtotal)}</td>
                </tr>
                <tr>
                  <td style={{ padding: '3px 4px', color: '#444' }}>CGST</td>
                  <td style={{ padding: '3px 4px', textAlign: 'right' }}>{cur(gstTotal / 2)}</td>
                </tr>
                <tr>
                  <td style={{ padding: '3px 4px', color: '#444' }}>SGST</td>
                  <td style={{ padding: '3px 4px', textAlign: 'right' }}>{cur(gstTotal / 2)}</td>
                </tr>
                <tr>
                  <td style={{ padding: '6px 4px', fontWeight: 700, fontSize: 12, borderTop: '2px solid #444', borderBottom: '2px solid #444' }}>Grand Total</td>
                  <td style={{ padding: '6px 4px', textAlign: 'right', fontWeight: 700, fontSize: 12, borderTop: '2px solid #444', borderBottom: '2px solid #444' }}>{cur(grandTotal)}</td>
                </tr>
                <tr>
                  <td style={{ padding: '5px 4px', fontWeight: 700, background: '#f0f0f0', fontSize: 11 }}>Balance Due</td>
                  <td style={{ padding: '5px 4px', textAlign: 'right', fontWeight: 700, background: '#f0f0f0', fontSize: 11 }}>{cur(grandTotal)}</td>
                </tr>
              </tbody>
            </table>
            <div style={{ textAlign: 'center', marginTop: 16, borderTop: BD, paddingTop: 10 }}>
              <div style={{ height: 50, marginBottom: 6 }} />
              <div style={{ fontSize: 10.5, fontWeight: 700, color: '#222' }}>Authorized Signature</div>
              <div style={{ fontSize: 10, color: '#555', marginTop: 2 }}>Director – {CO.directorName}</div>
            </div>
          </div>
        </div>

      </div>
    </>
  );
}
