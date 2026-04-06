import { useState } from 'react'
import { X, FileText, CheckCircle } from 'lucide-react'
import { DeliveryChallan } from '@/types/deliveryChallan'
import { invoiceService } from '@/services/invoiceService'

interface Props {
  selectedChallans: DeliveryChallan[]
  filterStartDate?: string
  filterEndDate?: string
  onSuccess: (invoice: any) => void
  onClose: () => void
}

const PAYMENT_TERMS = ['Net 15', 'Net 30', 'Net 45', 'Net 60']

export default function GenerateCombinedInvoiceModal({ selectedChallans, filterStartDate, filterEndDate, onSuccess, onClose }: Props) {
  const [paymentTerms, setPaymentTerms] = useState('Net 30')
  const [notes, setNotes] = useState('')
  const [startDate, setStartDate] = useState(filterStartDate || '')
  const [endDate, setEndDate] = useState(filterEndDate || '')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const branchName = selectedChallans[0]?.deliverTo?.gstTradeName || selectedChallans[0]?.deliverTo?.branchName || '—'
  const gstin = selectedChallans[0]?.deliverTo?.gstin || '—'
  const totalQty = selectedChallans.reduce((s, c) => s + (c.totalItemsCount || 0), 0)

  const handleGenerate = async () => {
    setError('')
    setSubmitting(true)
    try {
      const payload: any = {
        challanIds: selectedChallans.map(c => c._id),
        paymentTerms,
        notes: notes || undefined,
      }
      if (startDate && endDate) {
        payload.billingPeriod = { startDate: new Date(startDate).toISOString(), endDate: new Date(endDate).toISOString() }
      }
      const res = await invoiceService.generateCombinedInvoice(payload)
      onSuccess(res.data)
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Failed to generate invoice')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary-50 flex items-center justify-center">
              <FileText className="w-5 h-5 text-primary-600" />
            </div>
            <h2 className="text-base font-bold text-gray-900">Generate Combined Invoice</h2>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-5 max-h-[70vh] overflow-y-auto">
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-600">{error}</div>
          )}

          {/* Branch info */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-gray-50 rounded-xl p-3.5">
              <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest mb-1">Branch</p>
              <p className="text-sm font-semibold text-gray-900">{branchName}</p>
            </div>
            <div className="bg-gray-50 rounded-xl p-3.5">
              <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest mb-1">GSTIN</p>
              <p className="text-sm font-semibold text-gray-900 font-mono">{gstin}</p>
            </div>
          </div>

          {/* Challans list */}
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
              Challans Included ({selectedChallans.length})
            </p>
            <div className="border border-gray-200 rounded-xl overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="text-left px-3 py-2 text-[11px] font-semibold text-gray-500 uppercase">DC #</th>
                    <th className="text-left px-3 py-2 text-[11px] font-semibold text-gray-500 uppercase">Date</th>
                    <th className="text-right px-3 py-2 text-[11px] font-semibold text-gray-500 uppercase">Qty</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {selectedChallans.map(c => (
                    <tr key={c._id}>
                      <td className="px-3 py-2 font-mono font-semibold text-gray-900">{c.challanNumber}</td>
                      <td className="px-3 py-2 text-gray-600">{new Date(c.challanDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                      <td className="px-3 py-2 text-right text-gray-700">{(c.totalItemsCount || 0).toLocaleString('en-IN')}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-gray-50 border-t border-gray-200">
                  <tr>
                    <td colSpan={2} className="px-3 py-2 text-xs font-semibold text-gray-500">Total</td>
                    <td className="px-3 py-2 text-right text-sm font-bold text-gray-900">{totalQty.toLocaleString('en-IN')}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Billing period */}
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Billing Period (optional)</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-gray-500 mb-1">From</label>
                <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500 outline-none" />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">To</label>
                <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500 outline-none" />
              </div>
            </div>
          </div>

          {/* Payment terms */}
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Payment Terms <span className="text-red-400">*</span></p>
            <div className="flex gap-2 flex-wrap">
              {PAYMENT_TERMS.map(t => (
                <button key={t} onClick={() => setPaymentTerms(t)}
                  className={`px-4 py-2 rounded-xl text-sm font-semibold border transition-colors ${
                    paymentTerms === t
                      ? 'bg-primary-600 text-white border-primary-600'
                      : 'bg-white text-gray-700 border-gray-200 hover:border-primary-400'
                  }`}>
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Notes (optional)</label>
            <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={3}
              placeholder="Add notes for this invoice…"
              className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500 outline-none resize-none" />
          </div>
        </div>

        {/* Footer */}
        <div className="flex gap-3 px-6 py-4 border-t border-gray-100">
          <button onClick={onClose} disabled={submitting}
            className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 disabled:opacity-50">
            Cancel
          </button>
          <button onClick={handleGenerate} disabled={submitting}
            className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white disabled:opacity-50 flex items-center justify-center gap-2 btn-primary">
            {submitting ? 'Generating…' : <><CheckCircle className="w-4 h-4" /> Generate Invoice</>}
          </button>
        </div>
      </div>
    </div>
  )
}
