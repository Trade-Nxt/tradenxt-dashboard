import { useState, useRef } from 'react';
import { X, Upload, CheckCircle2, Lock, FileText } from 'lucide-react';
import { paymentService } from '@/services/paymentService';

interface Props {
  paymentId: string;
  invoiceNumber: string;
  amount?: number;
  onClose: () => void;
  onSuccess: (paymentId: string) => void;
}

export default function ProofOfPaymentModal({ paymentId, invoiceNumber, amount, onClose, onSuccess }: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [ref, setRef] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = async () => {
    if (!file) { setError('Please upload proof of payment.'); return; }
    setLoading(true);
    setError('');
    try {
      const res = await paymentService.markPaidWithProof(paymentId, { paymentReference: ref, notes, proof: file });
      onSuccess(res.data._id);
    } catch (e: any) {
      setError(e.response?.data?.error || 'Failed to mark as paid.');
    }
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" />
      <div
        className="relative bg-white rounded-3xl shadow-2xl w-full max-w-md animate-in zoom-in-95 fade-in duration-200 overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-br from-green-500 to-emerald-600 px-6 pt-6 pb-8">
          <div className="flex items-start justify-between mb-4">
            <div className="w-12 h-12 rounded-2xl bg-black/10 flex items-center justify-center">
              <Lock className="w-5 h-5 text-black" />
            </div>
            <button onClick={onClose} disabled={loading} className="p-1.5 rounded-xl bg-black/10 hover:bg-black/20 transition-colors">
              <X className="w-4 h-4 text-black" />
            </button>
          </div>
          <p className="text-black/60 text-xs font-semibold uppercase tracking-widest mb-1">Mark Payment Received</p>
          <p className="text-black font-bold text-base">{invoiceNumber}</p>
          {amount != null && (
            <p className="text-black text-3xl font-black mt-2">
              ₹{amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </p>
          )}
        </div>

        {/* Body */}
        <div className="px-6 py-5 space-y-4 -mt-3 bg-white rounded-t-3xl relative">

          {/* Proof upload */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Proof of Payment <span className="text-red-500">*</span>
            </label>
            <div
              onClick={() => inputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-4 flex flex-col items-center gap-2 cursor-pointer transition-colors ${
                file ? 'border-emerald-300 bg-emerald-50' : 'border-gray-200 hover:border-emerald-400 hover:bg-gray-50'
              }`}
            >
              {file ? (
                <div className="flex items-center gap-2 text-sm text-emerald-700 font-semibold">
                  <CheckCircle2 className="w-4 h-4" /> {file.name}
                </div>
              ) : (
                <>
                  <div className="w-9 h-9 rounded-xl bg-gray-100 flex items-center justify-center">
                    <Upload className="w-4 h-4 text-gray-400" />
                  </div>
                  <p className="text-xs text-gray-500">Click to upload image or PDF</p>
                </>
              )}
            </div>
            <input ref={inputRef} type="file" accept="image/*,.pdf" className="hidden" onChange={e => setFile(e.target.files?.[0] || null)} />
          </div>

          {/* Payment reference */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">Payment Reference</label>
            <input
              type="text"
              value={ref}
              onChange={e => setRef(e.target.value)}
              placeholder="UTR / Cheque no. / Transaction ID"
              className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
            />
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">Notes <span className="text-gray-400 font-normal">(optional)</span></label>
            <textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              rows={2}
              placeholder="Any additional notes…"
              className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none resize-none"
            />
          </div>

          {error && <p className="text-xs text-red-600 font-medium bg-red-50 px-3 py-2 rounded-xl">{error}</p>}

          {/* Actions */}
          <div className="flex gap-3 pt-1">
            <button
              onClick={onClose}
              disabled={loading}
              className="flex-1 py-2.5 rounded-2xl border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={loading}
              className="flex-1 py-2.5 rounded-2xl bg-gradient-to-r from-green-500 to-emerald-600 text-black text-sm font-semibold hover:from-green-600 hover:to-emerald-700 disabled:opacity-50 transition-all shadow-sm flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              {loading ? 'Processing…' : 'Confirm Payment'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
