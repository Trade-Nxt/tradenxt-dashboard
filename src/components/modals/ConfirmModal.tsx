import { ReactNode } from 'react'

interface Props {
  icon: ReactNode
  iconBg: string
  title: string
  subtitle?: string
  amount?: string
  amountSub?: string
  confirmLabel: string
  confirmCls: string
  loading: boolean
  onConfirm: () => void
  onClose: () => void
}

export default function ConfirmModal({ icon, iconBg, title, subtitle, amount, amountSub, confirmLabel, confirmCls, loading, onConfirm, onClose }: Props) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => !loading && onClose()}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
      <div
        className="relative bg-white rounded-3xl shadow-2xl w-full max-w-sm p-6 animate-in zoom-in-95 fade-in duration-200"
        onClick={e => e.stopPropagation()}
      >
        <div className={`w-14 h-14 rounded-2xl ${iconBg} flex items-center justify-center shadow-lg mx-auto mb-4`}>
          {icon}
        </div>
        <div className="text-center space-y-1 mb-6">
          <h3 className="text-lg font-bold text-gray-900">{title}</h3>
          {subtitle && <p className="text-sm text-gray-500">{subtitle}</p>}
          {amount && <p className="text-3xl font-bold text-gray-900 mt-3">{amount}</p>}
          {amountSub && <p className="text-xs text-gray-400">{amountSub}</p>}
        </div>
        <div className="flex gap-3">
          <button
            onClick={onClose}
            disabled={loading}
            className="flex-1 py-2.5 rounded-2xl border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className={`flex-1 py-2.5 rounded-2xl text-white text-sm font-semibold disabled:opacity-50 transition-all shadow-sm ${confirmCls}`}
          >
            {loading ? 'Processing…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
