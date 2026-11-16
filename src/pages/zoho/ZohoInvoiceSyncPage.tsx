import { useState, useEffect, useCallback } from 'react'
import { Send, History, X, FileText, Receipt, CheckCircle, XCircle, Clock, AlertTriangle, RefreshCw } from 'lucide-react'
import {
  zohoBooksApi, type InvoiceSyncRecord, type InvoiceSyncStats,
  fmtDate, fmtDateTime, fmtCurrency,
} from '@/services/zohoBooksService'
import {
  PageHeader, FilterBar, SearchInput, FilterSelect,
  DataTable, Th, Td, SkeletonRows, EmptyState, PaginationBar,
  SummaryCard, SyncStatusBadge, CopyButton, RelativeTime,
  Drawer, DetailSection, DetailRow,
  ConfirmDialog, Toast,
} from '@/components/zoho/ZohoShared'

const COLS = 9

function InvoiceTable({ type }: { type: 'customer' | 'vendor' }) {
  const [invoices, setInvoices] = useState<InvoiceSyncRecord[]>([])
  const [total, setTotal] = useState(0)
  const [pages, setPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [syncStatusFilter, setSyncStatusFilter] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null)
  const [confirmSync, setConfirmSync] = useState<InvoiceSyncRecord | null>(null)
  const [syncing, setSyncing] = useState<string | null>(null)
  const [historyInvoice, setHistoryInvoice] = useState<InvoiceSyncRecord | null>(null)
  const [historyRecords, setHistoryRecords] = useState<any[]>([])
  const [loadingHistory, setLoadingHistory] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 350)
    return () => clearTimeout(t)
  }, [search])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = {
        page, limit: 20,
        search: debouncedSearch || undefined,
        syncStatus: syncStatusFilter || undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      }
      const res = type === 'customer'
        ? await zohoBooksApi.getCustomerInvoices(params)
        : await zohoBooksApi.getVendorBills(params)
      setInvoices(res.data.invoices)
      setTotal(res.data.total)
      setPages(res.data.pages)
    } catch { setInvoices([]) }
    finally { setLoading(false) }
  }, [page, debouncedSearch, syncStatusFilter, startDate, endDate, type])

  useEffect(() => { load() }, [load])
  useEffect(() => { setPage(1) }, [debouncedSearch, syncStatusFilter, startDate, endDate])

  const handleSync = async (inv: InvoiceSyncRecord) => {
    setSyncing(inv._id)
    setConfirmSync(null)
    try {
      const res = type === 'customer'
        ? await zohoBooksApi.syncCustomerInvoice(inv._id)
        : await zohoBooksApi.syncVendorBill(inv._id)
      const d = res.data.data
      if (d.alreadySynced) {
        setToast({ message: `Already synced. Zoho ID: ${d.zohoDocumentId}`, type: 'info' })
      } else {
        setToast({ message: `Synced successfully. Zoho ${type === 'customer' ? 'Invoice' : 'Bill'}: ${d.zohoDocumentNumber}`, type: 'success' })
      }
      load()
    } catch (err: any) {
      setToast({ message: err.response?.data?.error || 'Sync failed.', type: 'error' })
    } finally { setSyncing(null) }
  }

  const openHistory = async (inv: InvoiceSyncRecord) => {
    setHistoryInvoice(inv)
    setLoadingHistory(true)
    try {
      const res = await zohoBooksApi.getSyncHistory(inv._id)
      setHistoryRecords(res.data.data)
    } catch { setHistoryRecords([]) }
    finally { setLoadingHistory(false) }
  }

  const syncStatus = (inv: InvoiceSyncRecord) => inv.zohoSync?.syncStatus || 'not_synced'
  const canSync = (inv: InvoiceSyncRecord) => !['synced', 'syncing'].includes(syncStatus(inv))
  const entityName = (inv: InvoiceSyncRecord) =>
    type === 'customer' ? inv.customerId?.companyName : inv.vendorId?.companyName

  const clearFilters = () => {
    setSearch(''); setSyncStatusFilter(''); setStartDate(''); setEndDate('')
  }
  const hasFilters = search || syncStatusFilter || startDate || endDate

  return (
    <div className="space-y-4">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <ConfirmDialog
        open={!!confirmSync}
        title={`Sync ${type === 'customer' ? 'Invoice' : 'Bill'} to Zoho Books`}
        message={`This will create a ${type === 'customer' ? 'customer invoice' : 'vendor bill'} in Zoho Books for ${confirmSync?.invoiceNumber}. This action cannot be automatically undone in Zoho. Confirm?`}
        onConfirm={() => confirmSync && handleSync(confirmSync)}
        onCancel={() => setConfirmSync(null)}
      />

      <FilterBar count={total} loading={loading}>
        <SearchInput value={search} onChange={setSearch} placeholder="Search invoice number…" className="min-w-[200px]" />
        <FilterSelect value={syncStatusFilter} onChange={setSyncStatusFilter} className="w-40">
          <option value="">All Statuses</option>
          <option value="not_synced">Not Synced</option>
          <option value="synced">Synced</option>
          <option value="failed">Failed</option>
          <option value="unknown">Unknown</option>
          <option value="syncing">Syncing</option>
        </FilterSelect>
        <input
          type="date" value={startDate} onChange={e => setStartDate(e.target.value)}
          className="text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white"
        />
        <input
          type="date" value={endDate} onChange={e => setEndDate(e.target.value)}
          className="text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white"
        />
        {hasFilters && (
          <button onClick={clearFilters} className="text-xs text-gray-500 hover:text-gray-700 underline">Clear filters</button>
        )}
      </FilterBar>

      <DataTable>
        <thead>
          <tr>
            <Th>Document No.</Th>
            <Th>{type === 'customer' ? 'Client' : 'Vendor'}</Th>
            <Th>Date</Th>
            <Th>Due Date</Th>
            <Th right>Amount</Th>
            <Th>Sync Status</Th>
            <Th>Zoho Document</Th>
            <Th>Last Attempt</Th>
            <Th>Actions</Th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50">
          {loading && <SkeletonRows cols={COLS} />}
          {!loading && invoices.length === 0 && (
            <EmptyState cols={COLS} icon={FileText} message="No invoices found." />
          )}
          {!loading && invoices.map(inv => (
            <tr key={inv._id} className="hover:bg-gray-50/80 transition-colors">
              <Td>
                <span className="font-mono text-xs font-semibold text-gray-900">{inv.invoiceNumber}</span>
              </Td>
              <Td>
                <p className="text-gray-800 truncate max-w-[160px]">{entityName(inv) || '—'}</p>
              </Td>
              <Td><span className="text-xs text-gray-600 whitespace-nowrap">{fmtDate(inv.invoiceDate)}</span></Td>
              <Td><span className="text-xs text-gray-600 whitespace-nowrap">{fmtDate(inv.dueDate)}</span></Td>
              <Td className="text-right">
                <span className="text-sm font-semibold text-gray-800">{fmtCurrency(inv.amount)}</span>
              </Td>
              <Td><SyncStatusBadge status={syncStatus(inv)} /></Td>
              <Td>
                {inv.zohoSync?.zohoDocumentNumber ? (
                  <div className="flex items-center gap-1">
                    <span className="font-mono text-xs text-gray-600">{inv.zohoSync.zohoDocumentNumber}</span>
                    <CopyButton value={inv.zohoSync.zohoDocumentNumber} />
                  </div>
                ) : inv.zohoSync?.zohoDocumentId ? (
                  <div className="flex items-center gap-1">
                    <span className="font-mono text-xs text-gray-500">{inv.zohoSync.zohoDocumentId}</span>
                    <CopyButton value={inv.zohoSync.zohoDocumentId} />
                  </div>
                ) : <span className="text-gray-300 text-xs">—</span>}
              </Td>
              <Td>
                <div>
                  <span className="text-xs text-gray-400">
                    <RelativeTime date={inv.zohoSync?.lastAttemptAt} />
                  </span>
                  {inv.zohoSync?.lastError && (
                    <p className="text-xs text-red-500 truncate max-w-[140px] mt-0.5" title={inv.zohoSync.lastError}>
                      {inv.zohoSync.lastError}
                    </p>
                  )}
                </div>
              </Td>
              <Td>
                <div className="flex items-center gap-1.5">
                  {canSync(inv) ? (
                    <button
                      onClick={() => setConfirmSync(inv)}
                      disabled={syncing === inv._id}
                      className="flex items-center gap-1 px-2.5 py-1.5 text-xs bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 font-medium transition-colors"
                    >
                      {syncing === inv._id
                        ? <RefreshCw className="h-3 w-3 animate-spin" />
                        : <Send className="h-3 w-3" />}
                      Sync
                    </button>
                  ) : (
                    <span className="text-xs text-emerald-600 flex items-center gap-1 font-medium">
                      <CheckCircle className="h-3 w-3" /> Synced
                    </span>
                  )}
                  <button
                    onClick={() => openHistory(inv)}
                    className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
                    title="View sync history"
                  >
                    <History className="h-3.5 w-3.5" />
                  </button>
                </div>
              </Td>
            </tr>
          ))}
        </tbody>
      </DataTable>
      <PaginationBar page={page} pages={pages} total={total} limit={20} onPage={setPage} />

      {/* History drawer */}
      <Drawer
        open={!!historyInvoice}
        onClose={() => { setHistoryInvoice(null); setHistoryRecords([]) }}
        title={`Sync History — ${historyInvoice?.invoiceNumber || ''}`}
        subtitle={type === 'customer' ? 'Customer Invoice' : 'Vendor Bill'}
        width="max-w-lg"
      >
        {historyInvoice && (
          <>
            <DetailSection title="Document">
              <DetailRow label="Invoice Number" value={historyInvoice.invoiceNumber} mono />
              <DetailRow label="Type" value={type === 'customer' ? 'Customer Invoice' : 'Vendor Bill'} />
              <DetailRow label={type === 'customer' ? 'Client' : 'Vendor'} value={entityName(historyInvoice)} />
              <DetailRow label="Date" value={fmtDate(historyInvoice.invoiceDate)} />
              <DetailRow label="Amount" value={fmtCurrency(historyInvoice.amount)} />
              <DetailRow label="Current Status" value={<SyncStatusBadge status={syncStatus(historyInvoice)} />} />
              {historyInvoice.zohoSync?.zohoDocumentId && (
                <DetailRow label="Zoho Document ID" value={historyInvoice.zohoSync.zohoDocumentId} mono copyable />
              )}
              {historyInvoice.zohoSync?.zohoDocumentNumber && (
                <DetailRow label="Zoho Document No." value={historyInvoice.zohoSync.zohoDocumentNumber} mono copyable />
              )}
              {historyInvoice.zohoSync?.syncedAt && (
                <DetailRow label="Synced At" value={fmtDateTime(historyInvoice.zohoSync.syncedAt)} />
              )}
              {historyInvoice.zohoSync?.attemptCount != null && (
                <DetailRow label="Total Attempts" value={String(historyInvoice.zohoSync.attemptCount)} />
              )}
            </DetailSection>

            <DetailSection title="Sync History">
              {loadingHistory ? (
                <p className="text-xs text-gray-400 py-4 text-center">Loading history…</p>
              ) : historyRecords.length === 0 ? (
                <p className="text-xs text-gray-400 py-4 text-center">No sync history found.</p>
              ) : (
                <div className="space-y-2 pt-1">
                  {historyRecords.map((r, i) => (
                    <div key={i} className="bg-gray-50 rounded-xl p-3 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <SyncStatusBadge status={r.syncStatus} />
                        <span className="text-xs text-gray-400">{fmtDateTime(r.updatedAt)}</span>
                      </div>
                      {r.zohoDocumentId && (
                        <p className="text-xs text-gray-600">
                          Zoho ID: <span className="font-mono">{r.zohoDocumentId}</span>
                        </p>
                      )}
                      {r.lastError && (
                        <p className="text-xs text-red-600 bg-red-50 rounded-lg px-2 py-1">{r.lastError}</p>
                      )}
                      <p className="text-xs text-gray-400">Attempts: {r.attemptCount}</p>
                    </div>
                  ))}
                </div>
              )}
            </DetailSection>
          </>
        )}
      </Drawer>
    </div>
  )
}

export default function ZohoInvoiceSyncPage() {
  const [tab, setTab] = useState<'customer' | 'vendor'>('customer')
  const [stats, setStats] = useState<InvoiceSyncStats | null>(null)

  useEffect(() => {
    zohoBooksApi.getInvoiceSyncStats().then(res => setStats(res.data.data)).catch(() => {})
  }, [])

  return (
    <div className="space-y-5">
      <PageHeader
        title="Invoice Sync"
        description="Manually synchronize TradeNXT invoices and vendor bills to Zoho Books. All sync operations require explicit confirmation."
        connectionStatus="connected"
      />

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <SummaryCard label="Customer Invoices" value={stats?.totalInvoices} icon={FileText} color="text-gray-700" />
        <SummaryCard label="Vendor Bills" value={stats?.totalBills} icon={Receipt} color="text-gray-600" />
        <SummaryCard label="Synced" value={stats?.synced} icon={CheckCircle} color="text-emerald-600" />
        <SummaryCard label="Not Synced" value={stats?.notSynced} icon={Clock} color="text-blue-600" sub="Awaiting sync" />
        <SummaryCard label="Failed / Unknown" value={(stats?.failed ?? 0) + (stats?.unknown ?? 0)} icon={XCircle} color="text-red-600" sub="Needs attention" />
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 bg-white rounded-t-xl px-1 pt-1 shadow-sm">
        {([
          { key: 'customer', label: 'Customer Invoices', icon: FileText },
          { key: 'vendor', label: 'Vendor Bills', icon: Receipt },
        ] as const).map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`flex items-center gap-2 px-5 py-3 text-sm font-medium border-b-2 transition-colors ${
              tab === t.key
                ? 'border-primary-600 text-primary-700'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <t.icon className="h-4 w-4" />
            {t.label}
          </button>
        ))}
      </div>

      <InvoiceTable key={tab} type={tab} />
    </div>
  )
}
