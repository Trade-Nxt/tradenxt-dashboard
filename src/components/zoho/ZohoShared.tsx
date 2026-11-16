import { ReactNode } from 'react'
import {
  RefreshCw, CheckCircle, XCircle, Clock, AlertTriangle, HelpCircle,
  Copy, Check, Wifi, WifiOff, Loader2, X, ChevronRight,
} from 'lucide-react'
import { SYNC_STATUS_COLORS, SYNC_STATUS_LABELS } from '@/services/zohoBooksService'

// ─── Copy to clipboard ────────────────────────────────────────────────────────

import { useState, useCallback } from 'react'

export function CopyButton({ value, className = '' }: { value: string; className?: string }) {
  const [copied, setCopied] = useState(false)
  const copy = useCallback(() => {
    navigator.clipboard.writeText(value).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    })
  }, [value])
  if (!value) return null
  return (
    <button
      onClick={e => { e.stopPropagation(); copy() }}
      className={`inline-flex items-center justify-center w-5 h-5 rounded text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors flex-shrink-0 ${className}`}
      title="Copy"
    >
      {copied ? <Check className="h-3 w-3 text-green-500" /> : <Copy className="h-3 w-3" />}
    </button>
  )
}

// ─── Badges ───────────────────────────────────────────────────────────────────

export function SyncStatusBadge({ status }: { status: string }) {
  const color = SYNC_STATUS_COLORS[status] || 'bg-gray-100 text-gray-500'
  const label = SYNC_STATUS_LABELS[status] || status
  const Icon =
    status === 'synced' ? CheckCircle :
    status === 'failed' ? XCircle :
    status === 'syncing' ? RefreshCw :
    status === 'unknown' ? HelpCircle :
    status === 'not_synced' ? Clock : AlertTriangle
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${color}`}>
      <Icon className={`h-3 w-3 ${status === 'syncing' ? 'animate-spin' : ''}`} />
      {label}
    </span>
  )
}

export function StatusBadge({ status }: { status: string }) {
  const active = status === 'active'
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${active ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' : 'bg-gray-100 text-gray-500'}`}>
      <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${active ? 'bg-emerald-500' : 'bg-gray-400'}`} />
      {active ? 'Active' : 'Inactive'}
    </span>
  )
}

export function MappingBadge({ mapped }: { mapped: boolean }) {
  return mapped ? (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700 ring-1 ring-blue-200">
      <CheckCircle className="h-3 w-3" /> Mapped
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700 ring-1 ring-amber-200">
      <AlertTriangle className="h-3 w-3" /> Unmapped
    </span>
  )
}

export function GstBadge({ gstTreatment }: { gstTreatment: string }) {
  if (!gstTreatment) return <span className="text-gray-400 text-xs">—</span>
  const map: Record<string, { label: string; cls: string }> = {
    business_gst: { label: 'GST Registered', cls: 'bg-violet-50 text-violet-700 ring-1 ring-violet-200' },
    business_registered_composition: { label: 'Composition', cls: 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200' },
    business_none: { label: 'Unregistered', cls: 'bg-gray-100 text-gray-600' },
    consumer: { label: 'Consumer', cls: 'bg-sky-50 text-sky-700 ring-1 ring-sky-200' },
    overseas: { label: 'Overseas', cls: 'bg-orange-50 text-orange-700 ring-1 ring-orange-200' },
    sez: { label: 'SEZ', cls: 'bg-teal-50 text-teal-700 ring-1 ring-teal-200' },
    deemed_export: { label: 'Deemed Export', cls: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200' },
  }
  const entry = map[gstTreatment] || { label: gstTreatment.replace(/_/g, ' '), cls: 'bg-gray-100 text-gray-600' }
  return <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${entry.cls}`}>{entry.label}</span>
}

// ─── Summary cards ────────────────────────────────────────────────────────────

export function SummaryCard({
  label, value, icon: Icon, color = 'text-gray-700', bg = 'bg-white', sub,
}: {
  label: string; value: number | string | undefined; icon: React.ElementType
  color?: string; bg?: string; sub?: string
}) {
  return (
    <div className={`${bg} rounded-xl border border-gray-200 p-4 flex items-start gap-3 shadow-sm`}>
      <div className={`p-2 rounded-lg bg-gray-50 ${color}`}>
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium text-gray-500 truncate">{label}</p>
        <p className={`text-2xl font-bold tracking-tight ${color}`}>{value ?? '—'}</p>
        {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
      </div>
    </div>
  )
}

// ─── Page header ──────────────────────────────────────────────────────────────

export function PageHeader({
  title, description, action, connectionStatus,
}: {
  title: string; description: string; action?: ReactNode; connectionStatus?: 'connected' | 'disconnected' | 'unknown'
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <div className="flex items-center gap-2.5 mb-0.5">
          <h1 className="text-xl font-bold text-gray-900 tracking-tight">{title}</h1>
          {connectionStatus === 'connected' && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
              <Wifi className="h-3 w-3" /> Connected
            </span>
          )}
          {connectionStatus === 'disconnected' && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-red-50 text-red-700 ring-1 ring-red-200">
              <WifiOff className="h-3 w-3" /> Disconnected
            </span>
          )}
        </div>
        <p className="text-sm text-gray-500">{description}</p>
      </div>
      {action && <div className="flex items-center gap-2 flex-shrink-0">{action}</div>}
    </div>
  )
}

// ─── Sync button ──────────────────────────────────────────────────────────────

export function SyncButton({
  onClick, loading, label = 'Sync from Zoho Books',
}: { onClick: () => void; loading: boolean; label?: string }) {
  return (
    <button
      onClick={onClick}
      disabled={loading}
      className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm transition-colors"
    >
      <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
      {loading ? 'Syncing…' : label}
    </button>
  )
}

// ─── Search toolbar ───────────────────────────────────────────────────────────

export function SearchInput({
  value, onChange, placeholder = 'Search…', className = '',
}: { value: string; onChange: (v: string) => void; placeholder?: string; className?: string }) {
  return (
    <div className={`relative ${className}`}>
      <svg className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
      </svg>
      <input
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full pl-9 pr-8 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white"
      />
      {value && (
        <button onClick={() => onChange('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  )
}

export function FilterSelect({
  value, onChange, children, className = '',
}: { value: string; onChange: (v: string) => void; children: ReactNode; className?: string }) {
  return (
    <select
      value={value}
      onChange={e => onChange(e.target.value)}
      className={`text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white ${className}`}
    >
      {children}
    </select>
  )
}

// ─── Table primitives ─────────────────────────────────────────────────────────

export function SkeletonRows({ cols, rows = 6 }: { cols: number; rows?: number }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, i) => (
        <tr key={i}>
          {Array.from({ length: cols }).map((_, j) => (
            <td key={j} className="px-4 py-3.5">
              <div className={`h-3.5 bg-gray-100 rounded-full animate-pulse ${j === 0 ? 'w-3/4' : j === cols - 1 ? 'w-1/2' : 'w-full'}`} />
            </td>
          ))}
        </tr>
      ))}
    </>
  )
}

export function EmptyState({ cols, message, icon: Icon }: { cols: number; message: string; icon?: React.ElementType }) {
  return (
    <tr>
      <td colSpan={cols} className="px-4 py-16 text-center">
        {Icon && <Icon className="h-10 w-10 text-gray-200 mx-auto mb-3" />}
        <p className="text-sm text-gray-400">{message}</p>
      </td>
    </tr>
  )
}

export function PaginationBar({
  page, pages, total, limit, onPage,
}: { page: number; pages: number; total: number; limit?: number; onPage: (p: number) => void }) {
  if (pages <= 1 && total === 0) return null
  const start = (page - 1) * (limit || 20) + 1
  const end = Math.min(page * (limit || 20), total)
  return (
    <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 bg-gray-50/50 text-sm">
      <span className="text-gray-500">
        {total > 0 ? `${start}–${end} of ${total.toLocaleString()}` : '0 records'}
      </span>
      {pages > 1 && (
        <div className="flex items-center gap-1">
          <button
            onClick={() => onPage(1)} disabled={page === 1}
            className="px-2 py-1 text-xs border border-gray-200 rounded hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed"
          >«</button>
          <button
            onClick={() => onPage(page - 1)} disabled={page === 1}
            className="px-3 py-1.5 text-xs border border-gray-200 rounded hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed"
          >Prev</button>
          <span className="px-3 py-1.5 text-xs text-gray-600 font-medium">{page} / {pages}</span>
          <button
            onClick={() => onPage(page + 1)} disabled={page === pages}
            className="px-3 py-1.5 text-xs border border-gray-200 rounded hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed"
          >Next</button>
          <button
            onClick={() => onPage(pages)} disabled={page === pages}
            className="px-2 py-1 text-xs border border-gray-200 rounded hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed"
          >»</button>
        </div>
      )}
    </div>
  )
}

// ─── Detail drawer ────────────────────────────────────────────────────────────

export function Drawer({
  open, onClose, title, subtitle, children, width = 'max-w-2xl',
}: {
  open: boolean; onClose: () => void; title: string; subtitle?: string
  children: ReactNode; width?: string
}) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="flex-1 bg-black/30 backdrop-blur-sm" onClick={onClose} />
      <div className={`relative flex flex-col bg-white shadow-2xl w-full ${width} h-full overflow-hidden`}>
        <div className="flex items-start justify-between px-6 py-4 border-b border-gray-100 flex-shrink-0">
          <div>
            <h2 className="text-base font-semibold text-gray-900">{title}</h2>
            {subtitle && <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>}
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {children}
        </div>
      </div>
    </div>
  )
}

// ─── Detail section ───────────────────────────────────────────────────────────

export function DetailSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-3 flex items-center gap-2">
        <span className="w-4 h-px bg-gray-200" />
        {title}
        <span className="flex-1 h-px bg-gray-100" />
      </h3>
      <div className="space-y-0 divide-y divide-gray-50">
        {children}
      </div>
    </div>
  )
}

export function DetailRow({
  label, value, mono = false, copyable = false, link,
}: {
  label: string; value: ReactNode; mono?: boolean; copyable?: boolean; link?: string
}) {
  const displayValue = value || <span className="text-gray-300">Not provided</span>
  return (
    <div className="flex items-start justify-between py-2.5 gap-4">
      <span className="text-xs text-gray-500 flex-shrink-0 w-40 pt-0.5">{label}</span>
      <div className="flex items-center gap-1.5 min-w-0 flex-1 justify-end">
        {link ? (
          <a href={link} className={`text-sm text-primary-600 hover:underline truncate ${mono ? 'font-mono text-xs' : ''}`}>{displayValue}</a>
        ) : (
          <span className={`text-sm text-gray-800 text-right ${mono ? 'font-mono text-xs' : ''} ${!value ? 'text-gray-300' : ''}`}>{displayValue}</span>
        )}
        {copyable && value && typeof value === 'string' && <CopyButton value={value} />}
      </div>
    </div>
  )
}

// ─── Address card ─────────────────────────────────────────────────────────────

export function AddressCard({ label, address }: {
  label: string
  address: { attention?: string; address?: string; street2?: string; city?: string; state?: string; zip?: string; country?: string; phone?: string } | null | undefined
}) {
  if (!address) return null
  const parts = [address.address, address.street2, address.city, address.state, address.zip, address.country].filter(Boolean)
  const isEmpty = !address.attention && parts.length === 0 && !address.phone
  return (
    <div className="bg-gray-50 rounded-lg p-3 text-sm">
      <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">{label}</p>
      {isEmpty ? (
        <p className="text-gray-300 text-xs">Not provided</p>
      ) : (
        <div className="space-y-0.5 text-gray-700">
          {address.attention && <p className="font-medium">{address.attention}</p>}
          {parts.map((p, i) => <p key={i}>{p}</p>)}
          {address.phone && (
            <a href={`tel:${address.phone}`} className="text-primary-600 hover:underline text-xs">{address.phone}</a>
          )}
        </div>
      )}
    </div>
  )
}

// ─── Confirm dialog ───────────────────────────────────────────────────────────

export function ConfirmDialog({
  open, title, message, onConfirm, onCancel, danger = false, loading = false,
}: {
  open: boolean; title: string; message: string
  onConfirm: () => void; onCancel: () => void; danger?: boolean; loading?: boolean
}) {
  if (!open) return null
  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-sm space-y-4">
        <div className="flex items-start gap-3">
          {danger && (
            <div className="p-2 rounded-full bg-red-50 flex-shrink-0">
              <AlertTriangle className="h-4 w-4 text-red-500" />
            </div>
          )}
          <div>
            <h3 className="font-semibold text-gray-900">{title}</h3>
            <p className="text-sm text-gray-500 mt-1">{message}</p>
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-1">
          <button onClick={onCancel} disabled={loading} className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900 rounded-lg hover:bg-gray-50 transition-colors">
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className={`px-4 py-2 text-sm text-white rounded-lg flex items-center gap-2 transition-colors ${danger ? 'bg-red-600 hover:bg-red-700' : 'bg-primary-600 hover:bg-primary-700'} disabled:opacity-50`}
          >
            {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Confirm
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Import dialog ────────────────────────────────────────────────────────────

export function ImportResultDialog({
  open, onClose, result, dataType,
}: {
  open: boolean; onClose: () => void
  result: { fetched: number; created?: number; updated?: number; upserted?: number; errors: number } | null
  dataType: string
}) {
  if (!open || !result) return null
  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-sm space-y-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-full bg-emerald-50">
            <CheckCircle className="h-5 w-5 text-emerald-500" />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900">Import Complete</h3>
            <p className="text-xs text-gray-500">{dataType} from Zoho Books</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {[
            { label: 'Fetched', value: result.fetched, color: 'text-gray-700' },
            { label: 'Created', value: result.created ?? result.upserted, color: 'text-emerald-600' },
            { label: 'Updated', value: result.updated, color: 'text-blue-600' },
            { label: 'Errors', value: result.errors, color: result.errors > 0 ? 'text-red-600' : 'text-gray-400' },
          ].filter(r => r.value !== undefined).map(r => (
            <div key={r.label} className="bg-gray-50 rounded-lg p-3 text-center">
              <p className={`text-xl font-bold ${r.color}`}>{r.value}</p>
              <p className="text-xs text-gray-500">{r.label}</p>
            </div>
          ))}
        </div>
        {result.errors > 0 && (
          <p className="text-xs text-red-600 bg-red-50 rounded-lg px-3 py-2">
            {result.errors} record(s) failed to import. Check server logs for details.
          </p>
        )}
        <button onClick={onClose} className="w-full py-2 text-sm font-medium bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors">
          Done
        </button>
      </div>
    </div>
  )
}

// ─── Toast ────────────────────────────────────────────────────────────────────

export function Toast({
  message, type, onClose,
}: { message: string; type: 'success' | 'error' | 'info'; onClose: () => void }) {
  const styles = {
    success: 'bg-emerald-50 border-emerald-200 text-emerald-800',
    error: 'bg-red-50 border-red-200 text-red-800',
    info: 'bg-blue-50 border-blue-200 text-blue-800',
  }
  const icons = {
    success: <CheckCircle className="h-4 w-4 text-emerald-500 flex-shrink-0" />,
    error: <XCircle className="h-4 w-4 text-red-500 flex-shrink-0" />,
    info: <HelpCircle className="h-4 w-4 text-blue-500 flex-shrink-0" />,
  }
  return (
    <div className={`flex items-center gap-3 px-4 py-3 rounded-xl border text-sm shadow-sm ${styles[type]}`}>
      {icons[type]}
      <span className="flex-1">{message}</span>
      <button onClick={onClose} className="opacity-50 hover:opacity-100 transition-opacity">
        <X className="h-4 w-4" />
      </button>
    </div>
  )
}

// ─── Table wrapper ────────────────────────────────────────────────────────────

export function DataTable({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm ${className}`}>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-100 text-sm">
          {children}
        </table>
      </div>
    </div>
  )
}

export function Th({ children, right = false }: { children: ReactNode; right?: boolean }) {
  return (
    <th className={`px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap bg-gray-50 ${right ? 'text-right' : 'text-left'}`}>
      {children}
    </th>
  )
}

export function Td({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <td className={`px-4 py-3.5 ${className}`}>{children}</td>
}

// ─── Filter toolbar ───────────────────────────────────────────────────────────

export function FilterBar({ children, count, loading }: { children: ReactNode; count?: number; loading?: boolean }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 px-4 py-3 flex flex-wrap gap-3 items-center shadow-sm">
      {children}
      <span className="text-xs text-gray-400 ml-auto font-medium">
        {loading ? (
          <span className="flex items-center gap-1"><Loader2 className="h-3 w-3 animate-spin" /> Loading…</span>
        ) : count !== undefined ? (
          `${count.toLocaleString()} records`
        ) : null}
      </span>
    </div>
  )
}

// ─── Breadcrumb row ───────────────────────────────────────────────────────────

export function BreadcrumbRow({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav className="flex items-center gap-1 text-xs text-gray-400">
      {items.map((item, i) => (
        <span key={i} className="flex items-center gap-1">
          {i > 0 && <ChevronRight className="h-3 w-3" />}
          {item.href ? (
            <a href={item.href} className="hover:text-gray-600 transition-colors">{item.label}</a>
          ) : (
            <span className="text-gray-600 font-medium">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  )
}

// ─── Relative time ────────────────────────────────────────────────────────────

export function RelativeTime({ date }: { date: string | null | undefined }) {
  if (!date) return <span className="text-gray-300">—</span>
  const d = new Date(date)
  const now = Date.now()
  const diff = now - d.getTime()
  const mins = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)
  let rel = ''
  if (mins < 1) rel = 'just now'
  else if (mins < 60) rel = `${mins}m ago`
  else if (hours < 24) rel = `${hours}h ago`
  else if (days < 30) rel = `${days}d ago`
  else rel = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
  const exact = d.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
  return <span title={exact} className="cursor-default">{rel}</span>
}
