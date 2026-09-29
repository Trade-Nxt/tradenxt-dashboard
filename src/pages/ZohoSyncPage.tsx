import { useState, useEffect, useCallback } from 'react'
import { RefreshCw, Search, Play, CheckCircle, XCircle, Clock, SkipForward } from 'lucide-react'
import {
  zohoApi,
  ENTITY_TYPE_LABELS,
  ENTITY_TYPE_COLORS,
  STATUS_COLORS,
  type ZohoSyncLog,
  type ZohoSyncStats,
} from '@/services/zohoService'

const PAGE_SIZE = 20

export default function ZohoSyncPage() {
  const [logs, setLogs] = useState<ZohoSyncLog[]>([])
  const [stats, setStats] = useState<ZohoSyncStats | null>(null)
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(false)
  const [statsLoading, setStatsLoading] = useState(false)
  const [triggering, setTriggering] = useState(false)
  const [triggerMsg, setTriggerMsg] = useState('')

  const [entityType, setEntityType] = useState('')
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [page, setPage] = useState(1)

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 400)
    return () => clearTimeout(t)
  }, [search])

  const fetchStats = useCallback(async () => {
    setStatsLoading(true)
    try {
      const res = await zohoApi.getStats()
      setStats(res.data.data)
    } catch { /* silent */ }
    finally { setStatsLoading(false) }
  }, [])

  const fetchLogs = useCallback(async () => {
    setLoading(true)
    try {
      const res = await zohoApi.getLogs({
        entityType: entityType || undefined,
        status: status || undefined,
        search: debouncedSearch || undefined,
        page,
        limit: PAGE_SIZE,
      })
      setLogs(res.data.data)
      setTotal(res.data.pagination.total)
      setTotalPages(res.data.pagination.pages)
    } catch { setLogs([]) }
    finally { setLoading(false) }
  }, [entityType, status, debouncedSearch, page])

  useEffect(() => { fetchStats() }, [fetchStats])
  useEffect(() => { fetchLogs() }, [fetchLogs])
  useEffect(() => { setPage(1) }, [entityType, status, debouncedSearch])

  const handleTrigger = async () => {
    setTriggering(true)
    setTriggerMsg('')
    try {
      const res = await zohoApi.triggerSync()
      setTriggerMsg(res.data.message)
      setTimeout(() => { fetchStats(); fetchLogs() }, 3000)
    } catch {
      setTriggerMsg('Failed to trigger sync. Check server logs.')
    } finally {
      setTriggering(false)
    }
  }

  const StatCard = ({ label, value, color }: { label: string; value: number; color: string }) => (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <p className="text-sm text-gray-500">{label}</p>
      <p className={`text-2xl font-bold mt-1 ${color}`}>{statsLoading ? '—' : value ?? 0}</p>
    </div>
  )

  const statusIcon = (s: string) => {
    if (s === 'synced') return <CheckCircle className="h-4 w-4 text-green-500" />
    if (s === 'failed') return <XCircle className="h-4 w-4 text-red-500" />
    if (s === 'pending') return <Clock className="h-4 w-4 text-blue-500" />
    return <SkipForward className="h-4 w-4 text-gray-400" />
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Zoho Books Sync</h1>
          <p className="text-sm text-gray-500 mt-0.5">ERP integration — nightly sync runs at 00:15. All entries pushed to Zoho Books.</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => { fetchStats(); fetchLogs() }}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            onClick={handleTrigger}
            disabled={triggering}
            className="flex items-center gap-1.5 px-3 py-2 text-sm bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
          >
            <Play className="h-4 w-4" />
            {triggering ? 'Triggering…' : 'Run Sync Now'}
          </button>
        </div>
      </div>

      {triggerMsg && (
        <div className="bg-blue-50 border border-blue-200 text-blue-800 text-sm rounded-lg px-4 py-3">
          {triggerMsg}
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
        <StatCard label="Synced" value={stats?.byStatus?.synced ?? 0} color="text-green-600" />
        <StatCard label="Pending" value={stats?.byStatus?.pending ?? 0} color="text-blue-600" />
        <StatCard label="Failed" value={stats?.byStatus?.failed ?? 0} color="text-red-600" />
        <StatCard label="Skipped" value={stats?.byStatus?.skipped ?? 0} color="text-gray-500" />
        <StatCard label="Queue — Clients" value={stats?.pendingInQueue?.customers ?? 0} color="text-indigo-600" />
        <StatCard label="Queue — Vendors" value={stats?.pendingInQueue?.vendors ?? 0} color="text-purple-600" />
        <StatCard label="Queue — Invoices" value={(stats?.pendingInQueue?.clientInvoices ?? 0) + (stats?.pendingInQueue?.vendorBills ?? 0)} color="text-orange-600" />
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 flex flex-wrap gap-3 items-center">
        <select
          value={entityType}
          onChange={e => setEntityType(e.target.value)}
          className="text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
        >
          <option value="">All Types</option>
          <option value="customer">Client Master</option>
          <option value="vendor">Vendor Master</option>
          <option value="client_invoice">Client Invoice</option>
          <option value="vendor_bill">Vendor Bill</option>
        </select>

        <select
          value={status}
          onChange={e => setStatus(e.target.value)}
          className="text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
        >
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="synced">Synced</option>
          <option value="failed">Failed</option>
          <option value="skipped">Skipped</option>
        </select>

        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by code or invoice number…"
            className="w-full pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>

        <span className="text-sm text-gray-400 ml-auto">
          {loading ? 'Loading…' : `${total.toLocaleString()} entries`}
        </span>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Type</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Reference</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Zoho ID</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Status</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Attempts</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Last Attempt</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Synced At</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Error</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading && (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-gray-400">
                    <RefreshCw className="h-5 w-5 animate-spin mx-auto mb-2" />
                    Loading sync logs…
                  </td>
                </tr>
              )}
              {!loading && logs.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-gray-400">
                    No sync logs found.
                  </td>
                </tr>
              )}
              {!loading && logs.map(log => (
                <tr key={log._id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${ENTITY_TYPE_COLORS[log.entityType]}`}>
                      {ENTITY_TYPE_LABELS[log.entityType]}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-gray-700">
                    {log.entityRef || <span className="text-gray-400">—</span>}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-gray-500">
                    {log.zohoId || <span className="text-gray-300">—</span>}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[log.status]}`}>
                      {statusIcon(log.status)}
                      {log.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-500 text-center">{log.attemptCount}</td>
                  <td className="px-4 py-3 text-gray-500 text-xs whitespace-nowrap">
                    {log.lastAttemptAt
                      ? new Date(log.lastAttemptAt).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })
                      : <span className="text-gray-300">—</span>}
                  </td>
                  <td className="px-4 py-3 text-gray-500 text-xs whitespace-nowrap">
                    {log.syncedAt
                      ? new Date(log.syncedAt).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })
                      : <span className="text-gray-300">—</span>}
                  </td>
                  <td className="px-4 py-3 text-red-600 text-xs max-w-[200px] truncate" title={log.errorMessage || ''}>
                    {log.errorMessage || <span className="text-gray-300">—</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200 bg-gray-50">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1 || loading}
              className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg hover:bg-white disabled:opacity-40"
            >
              Previous
            </button>
            <span className="text-sm text-gray-500">Page {page} of {totalPages}</span>
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages || loading}
              className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg hover:bg-white disabled:opacity-40"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
