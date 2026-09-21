import React, { useState, useEffect, useCallback } from 'react'
import { Search, Download, ChevronDown, ChevronRight, RefreshCw, Filter } from 'lucide-react'
import {
  auditApi, exportAuditLogsToExcel,
  AUDIT_CATEGORIES, CATEGORY_COLORS,
  type AuditLog, type AuditFilters, type AuditClient, type AuditBranch
} from '@/services/auditService'

const PAGE_SIZE = 50

export default function AuditLogPage() {
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [expandedRow, setExpandedRow] = useState<string | null>(null)

  const [clients, setClients] = useState<AuditClient[]>([])
  const [branches, setBranches] = useState<AuditBranch[]>([])

  // Filters
  const [selectedClient, setSelectedClient] = useState('')
  const [selectedBranch, setSelectedBranch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('')
  const [selectedStatus, setSelectedStatus] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [page, setPage] = useState(1)

  // Load clients for dropdowns once
  useEffect(() => {
    auditApi.getClients().then(res => {
      setClients(res.data.clients)
      setBranches(res.data.branches)
    }).catch(() => {})
  }, [])

  // Debounce search — 400ms after user stops typing
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 400)
    return () => clearTimeout(t)
  }, [search])

  const filteredBranches = selectedClient
    ? branches.filter(b => b.parentCustomerId === selectedClient)
    : branches

  const buildFilters = useCallback((): AuditFilters => ({
    customerId: selectedClient || undefined,
    branchId: selectedBranch || undefined,
    category: selectedCategory || undefined,
    status: selectedStatus || undefined,
    startDate: startDate || undefined,
    endDate: endDate || undefined,
    search: debouncedSearch || undefined,
    page,
    limit: PAGE_SIZE,
  }), [selectedClient, selectedBranch, selectedCategory, selectedStatus, startDate, endDate, debouncedSearch, page])

  const fetchLogs = useCallback(async () => {
    setLoading(true)
    try {
      const res = await auditApi.getLogs(buildFilters())
      setLogs(res.data.logs)
      setTotal(res.data.total)
      setTotalPages(res.data.totalPages)
    } catch {
      setLogs([])
    } finally {
      setLoading(false)
    }
  }, [buildFilters])

  useEffect(() => { fetchLogs() }, [fetchLogs])

  // Reset to page 1 whenever any filter changes
  useEffect(() => {
    setPage(1)
  }, [selectedClient, selectedBranch, selectedCategory, selectedStatus, startDate, endDate, debouncedSearch])

  const handleExport = async () => {
    setExporting(true)
    try {
      const res = await auditApi.getLogs({ ...buildFilters(), page: 1, limit: 10000 })
      exportAuditLogsToExcel(res.data.logs, buildFilters())
    } catch {
      alert('Export failed. Please try again.')
    } finally {
      setExporting(false)
    }
  }

  const clearFilters = () => {
    setSelectedClient('')
    setSelectedBranch('')
    setSelectedCategory('')
    setSelectedStatus('')
    setStartDate('')
    setEndDate('')
    setSearch('')
    setDebouncedSearch('')
    setPage(1)
  }

  const hasFilters = selectedClient || selectedBranch || selectedCategory || selectedStatus || startDate || endDate || search

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Audit Log</h1>
          <p className="text-sm text-gray-500 mt-0.5">Complete activity history across all clients and branches</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchLogs}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            onClick={handleExport}
            disabled={exporting || loading}
            className="flex items-center gap-1.5 px-3 py-2 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            {exporting ? 'Exporting…' : 'Export Excel'}
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
        <div className="flex items-center gap-2 text-sm font-medium text-gray-700">
          <Filter className="h-4 w-4" />
          Filters
          {hasFilters && (
            <button onClick={clearFilters} className="ml-auto text-xs text-red-500 hover:text-red-700 font-normal">
              Clear all
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <select
            value={selectedClient}
            onChange={e => { setSelectedClient(e.target.value); setSelectedBranch('') }}
            className="col-span-1 text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            <option value="">All Clients</option>
            {clients.map(c => (
              <option key={c._id} value={c._id}>{c.companyName}</option>
            ))}
          </select>

          <select
            value={selectedBranch}
            onChange={e => setSelectedBranch(e.target.value)}
            className="col-span-1 text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
            disabled={filteredBranches.length === 0}
          >
            <option value="">All Branches</option>
            {filteredBranches.map(b => (
              <option key={b._id} value={b._id}>{b.branchName || b.companyName} ({b.branchCode})</option>
            ))}
          </select>

          <select
            value={selectedCategory}
            onChange={e => setSelectedCategory(e.target.value)}
            className="col-span-1 text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            {AUDIT_CATEGORIES.map(c => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>

          <select
            value={selectedStatus}
            onChange={e => setSelectedStatus(e.target.value)}
            className="col-span-1 text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            <option value="">All Statuses</option>
            <option value="success">Success</option>
            <option value="failed">Failed</option>
          </select>

          <input
            type="date"
            value={startDate}
            onChange={e => setStartDate(e.target.value)}
            className="col-span-1 text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
          />

          <input
            type="date"
            value={endDate}
            onChange={e => setEndDate(e.target.value)}
            className="col-span-1 text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by description, actor, action, or reference…"
            className="w-full pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>
      </div>

      {/* Stats bar */}
      <div className="flex items-center justify-between text-sm text-gray-500">
        <span>
          {loading ? 'Loading…' : `${total.toLocaleString()} total entries`}
          {hasFilters && ' (filtered)'}
        </span>
        <span>Page {page} of {totalPages}</span>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="w-8 px-3 py-3" />
                <th className="px-4 py-3 text-left font-medium text-gray-500 whitespace-nowrap">Timestamp</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Client</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Branch</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Actor</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Category</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Description</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Ref</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading && (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center text-gray-400">
                    <RefreshCw className="h-5 w-5 animate-spin mx-auto mb-2" />
                    Loading audit logs…
                  </td>
                </tr>
              )}
              {!loading && logs.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center text-gray-400">
                    No audit logs found for the selected filters.
                  </td>
                </tr>
              )}
              {!loading && logs.map(log => (
                // Fix #1: key on Fragment, not on inner <tr>
                <React.Fragment key={log._id}>
                  <tr
                    className={`hover:bg-gray-50 cursor-pointer ${expandedRow === log._id ? 'bg-gray-50' : ''}`}
                    onClick={() => setExpandedRow(expandedRow === log._id ? null : log._id)}
                  >
                    <td className="px-3 py-3 text-gray-400">
                      {expandedRow === log._id
                        ? <ChevronDown className="h-4 w-4" />
                        : <ChevronRight className="h-4 w-4" />
                      }
                    </td>
                    <td className="px-4 py-3 text-gray-500 whitespace-nowrap text-xs">
                      {new Date(log.createdAt).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-900 max-w-[140px] truncate">
                      {log.customerId?.companyName || <span className="text-gray-400">—</span>}
                    </td>
                    <td className="px-4 py-3 text-gray-600 max-w-[120px] truncate">
                      {log.branchId?.branchName || log.branchId?.companyName || <span className="text-gray-400">HQ</span>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-gray-800 text-xs">{log.actorName}</div>
                      <div className="text-gray-400 text-xs">{log.actorRole.replace(/_/g, ' ')}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${CATEGORY_COLORS[log.category] || 'bg-gray-100 text-gray-700'}`}>
                        {log.category}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-700 max-w-[280px]">
                      <span className="line-clamp-2 text-xs">{log.description}</span>
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-xs whitespace-nowrap">
                      {log.entityRef || <span className="text-gray-300">—</span>}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                        log.status === 'success' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                      }`}>
                        {log.status}
                      </span>
                    </td>
                  </tr>

                  {expandedRow === log._id && (
                    <tr className="bg-gray-50">
                      <td colSpan={9} className="px-6 py-4">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
                          <div>
                            <p className="font-semibold text-gray-500 uppercase tracking-wide mb-1">Action</p>
                            <p className="font-mono text-gray-800 bg-white border border-gray-200 rounded px-2 py-1">{log.action}</p>
                          </div>
                          {log.actorEmail && (
                            <div>
                              <p className="font-semibold text-gray-500 uppercase tracking-wide mb-1">Actor Email</p>
                              <p className="text-gray-700">{log.actorEmail}</p>
                            </div>
                          )}
                          {log.ipAddress && (
                            <div>
                              <p className="font-semibold text-gray-500 uppercase tracking-wide mb-1">IP Address</p>
                              <p className="text-gray-700 font-mono">{log.ipAddress.replace(/^::ffff:/, '')}</p>
                            </div>
                          )}
                          {log.errorMessage && (
                            <div>
                              <p className="font-semibold text-red-500 uppercase tracking-wide mb-1">Error</p>
                              <p className="text-red-700">{log.errorMessage}</p>
                            </div>
                          )}
                          {log.metadata && Object.keys(log.metadata).length > 0 && (
                            <div className="col-span-2 md:col-span-4">
                              <p className="font-semibold text-gray-500 uppercase tracking-wide mb-1">Details</p>
                              <div className="bg-white border border-gray-200 rounded p-3 grid grid-cols-2 md:grid-cols-4 gap-2">
                                {Object.entries(log.metadata).map(([k, v]) => (
                                  <div key={k}>
                                    <span className="text-gray-400 capitalize">{k.replace(/([A-Z])/g, ' $1').trim()}: </span>
                                    <span className="text-gray-800 font-medium">
                                      {typeof v === 'object' ? JSON.stringify(v) : String(v ?? '—')}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200 bg-gray-50">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1 || loading}
              className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg hover:bg-white disabled:opacity-40"
            >
              Previous
            </button>
            <div className="flex items-center gap-1">
              {Array.from({ length: Math.min(7, totalPages) }, (_, i) => {
                let pageNum: number
                if (totalPages <= 7) {
                  pageNum = i + 1
                } else if (page <= 4) {
                  pageNum = i + 1
                } else if (page >= totalPages - 3) {
                  pageNum = totalPages - 6 + i
                } else {
                  pageNum = page - 3 + i
                }
                return (
                  <button
                    key={pageNum}
                    onClick={() => setPage(pageNum)}
                    className={`w-8 h-8 text-sm rounded-lg ${page === pageNum ? 'bg-primary-600 text-white' : 'hover:bg-white border border-gray-300'}`}
                  >
                    {pageNum}
                  </button>
                )
              })}
            </div>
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
