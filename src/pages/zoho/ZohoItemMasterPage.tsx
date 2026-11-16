import { useState, useEffect, useCallback } from 'react'
import { Boxes, CheckCircle, Tag, Link2, ExternalLink, Package } from 'lucide-react'
import {
  zohoBooksApi, type ZohoItem, type ItemStats,
  fmtDate, fmtDateTime, fmtRate,
} from '@/services/zohoBooksService'
import {
  PageHeader, SyncButton, SummaryCard, FilterBar, SearchInput, FilterSelect,
  DataTable, Th, Td, SkeletonRows, EmptyState, PaginationBar,
  StatusBadge, MappingBadge, CopyButton, RelativeTime,
  Drawer, DetailSection, DetailRow,
  ImportResultDialog, Toast,
} from '@/components/zoho/ZohoShared'

const COLS = 11

function ItemTypeBadge({ type }: { type: string }) {
  const map: Record<string, string> = {
    sales: 'bg-blue-50 text-blue-700',
    purchases: 'bg-orange-50 text-orange-700',
    sales_and_purchases: 'bg-violet-50 text-violet-700',
    inventory: 'bg-teal-50 text-teal-700',
  }
  const cls = map[type] || 'bg-gray-100 text-gray-600'
  const label = type === 'sales_and_purchases' ? 'Sales & Purchases' : type ? type.charAt(0).toUpperCase() + type.slice(1) : '—'
  return <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${cls}`}>{label}</span>
}

export default function ZohoItemMasterPage() {
  const [items, setItems] = useState<ZohoItem[]>([])
  const [stats, setStats] = useState<ItemStats | null>(null)
  const [total, setTotal] = useState(0)
  const [pages, setPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [itemTypeFilter, setItemTypeFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [selected, setSelected] = useState<ZohoItem | null>(null)
  const [importResult, setImportResult] = useState<any>(null)
  const [showImportResult, setShowImportResult] = useState(false)
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null)

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 350)
    return () => clearTimeout(t)
  }, [search])

  const loadStats = useCallback(async () => {
    try {
      const res = await zohoBooksApi.getItemStats()
      setStats(res.data.data)
    } catch { /* silent */ }
  }, [])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await zohoBooksApi.getItems({
        page, limit: 20,
        search: debouncedSearch || undefined,
        itemType: itemTypeFilter || undefined,
        status: statusFilter || undefined,
      })
      setItems(res.data.data)
      setTotal(res.data.pagination.total)
      setPages(res.data.pagination.pages)
    } catch { setItems([]) }
    finally { setLoading(false) }
  }, [page, debouncedSearch, itemTypeFilter, statusFilter])

  useEffect(() => { load(); loadStats() }, [load, loadStats])
  useEffect(() => { setPage(1) }, [debouncedSearch, itemTypeFilter, statusFilter])

  const handleSync = async () => {
    setSyncing(true)
    try {
      const res = await zohoBooksApi.syncItems()
      setImportResult(res.data.data)
      setShowImportResult(true)
      load(); loadStats()
    } catch (err: any) {
      setToast({ message: err.response?.data?.error || 'Sync failed.', type: 'error' })
    } finally { setSyncing(false) }
  }

  return (
    <div className="space-y-5">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      <ImportResultDialog open={showImportResult} onClose={() => setShowImportResult(false)} result={importResult} dataType="Items" />

      <PageHeader
        title="Item Master"
        description="Products and services imported from Zoho Books. Used for invoice line-item mapping."
        connectionStatus="connected"
        action={<SyncButton onClick={handleSync} loading={syncing} label="Import from Zoho Books" />}
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <SummaryCard label="Total Items" value={stats?.total} icon={Boxes} color="text-gray-700" />
        <SummaryCard label="Active" value={stats?.active} icon={CheckCircle} color="text-emerald-600" />
        <SummaryCard label="With Tax" value={stats?.taxable} icon={Tag} color="text-violet-600"
          sub="Items with tax rate set" />
        <SummaryCard label="Unmapped" value={stats?.unmapped} icon={Link2} color="text-amber-600"
          sub={stats ? `${stats.mapped} mapped` : undefined} />
      </div>

      <FilterBar count={total} loading={loading}>
        <SearchInput
          value={search} onChange={setSearch}
          placeholder="Search name, SKU, HSN/SAC…"
          className="flex-1 min-w-[220px]"
        />
        <FilterSelect value={itemTypeFilter} onChange={setItemTypeFilter} className="w-44">
          <option value="">All Types</option>
          <option value="sales">Sales</option>
          <option value="purchases">Purchases</option>
          <option value="sales_and_purchases">Sales & Purchases</option>
          <option value="inventory">Inventory</option>
        </FilterSelect>
        <FilterSelect value={statusFilter} onChange={setStatusFilter} className="w-36">
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </FilterSelect>
      </FilterBar>

      <DataTable>
        <thead>
          <tr>
            <Th>Item Name</Th>
            <Th>SKU</Th>
            <Th>Type</Th>
            <Th>Product Type</Th>
            <Th>HSN / SAC</Th>
            <Th>Unit</Th>
            <Th right>Sales Rate</Th>
            <Th right>Purchase Rate</Th>
            <Th>Sales Account</Th>
            <Th>Status</Th>
            <Th>Mapping</Th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50">
          {loading && <SkeletonRows cols={COLS} />}
          {!loading && items.length === 0 && (
            <EmptyState cols={COLS} icon={Package} message="No items found. Run an import to fetch from Zoho Books." />
          )}
          {!loading && items.map(item => (
            <tr key={item._id} className="hover:bg-gray-50/80 cursor-pointer transition-colors" onClick={() => setSelected(item)}>
              <Td>
                <div>
                  <p className="font-medium text-gray-900 truncate max-w-[200px]">{item.itemName}</p>
                  {item.description && (
                    <p className="text-xs text-gray-400 truncate max-w-[200px]">{item.description}</p>
                  )}
                </div>
              </Td>
              <Td>
                {item.sku ? (
                  <div className="flex items-center gap-1">
                    <span className="font-mono text-xs text-gray-600">{item.sku}</span>
                    <CopyButton value={item.sku} />
                  </div>
                ) : <span className="text-gray-300 text-xs">—</span>}
              </Td>
              <Td><ItemTypeBadge type={item.itemType} /></Td>
              <Td>
                {item.productType ? (
                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                    item.productType === 'goods' ? 'bg-blue-50 text-blue-700' :
                    item.productType === 'service' ? 'bg-purple-50 text-purple-700' :
                    'bg-gray-100 text-gray-600'
                  }`}>
                    {item.productType.charAt(0).toUpperCase() + item.productType.slice(1).replace('_', ' ')}
                  </span>
                ) : <span className="text-gray-300 text-xs">—</span>}
              </Td>
              <Td>
                {item.hsnOrSac ? (
                  <div className="flex items-center gap-1">
                    <span className="font-mono text-xs text-gray-600">{item.hsnOrSac}</span>
                    <CopyButton value={item.hsnOrSac} />
                  </div>
                ) : <span className="text-gray-300 text-xs">—</span>}
              </Td>
              <Td><span className="text-xs text-gray-600">{item.unit || '—'}</span></Td>
              <Td className="text-right"><span className="text-sm font-medium text-gray-800">{fmtRate(item.salesRate)}</span></Td>
              <Td className="text-right"><span className="text-sm font-medium text-gray-800">{fmtRate(item.purchaseRate)}</span></Td>
              <Td>
                <span className="text-xs text-gray-600 truncate max-w-[120px] block" title={item.salesAccountName}>
                  {item.salesAccountName || <span className="text-gray-300">—</span>}
                </span>
              </Td>
              <Td><StatusBadge status={item.status} /></Td>
              <Td><MappingBadge mapped={!!item.isMapped} /></Td>
            </tr>
          ))}
        </tbody>
      </DataTable>
      <PaginationBar page={page} pages={pages} total={total} limit={20} onPage={setPage} />

      <Drawer
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected?.itemName || 'Item Details'}
        subtitle={selected?.zohoItemId ? `Zoho Item ID: ${selected.zohoItemId}` : undefined}
        width="max-w-2xl"
      >
        {selected && (
          <>
            <DetailSection title="Product Information">
              <DetailRow label="Item Name" value={selected.itemName} />
              <DetailRow label="SKU" value={selected.sku} mono copyable />
              <DetailRow label="Zoho Item ID" value={selected.zohoItemId} mono copyable />
              <DetailRow label="Description" value={selected.description} />
              <DetailRow label="Item Type" value={<ItemTypeBadge type={selected.itemType} />} />
              <DetailRow label="Product Type" value={selected.productType ? selected.productType.charAt(0).toUpperCase() + selected.productType.slice(1) : null} />
              <DetailRow label="Unit" value={selected.unit} />
              <DetailRow label="Status" value={<StatusBadge status={selected.status} />} />
            </DetailSection>

            <DetailSection title="Pricing">
              <DetailRow label="Sales Rate" value={fmtRate(selected.salesRate)} />
              <DetailRow label="Purchase Rate" value={fmtRate(selected.purchaseRate)} />
              {selected.salesDescription && <DetailRow label="Sales Description" value={selected.salesDescription} />}
              {selected.purchaseDescription && <DetailRow label="Purchase Description" value={selected.purchaseDescription} />}
            </DetailSection>

            <DetailSection title="Tax Information">
              <DetailRow label="HSN / SAC" value={selected.hsnOrSac} mono copyable />
              <DetailRow label="Tax Name" value={selected.taxName} />
              <DetailRow label="Tax Percentage" value={selected.taxPercentage != null ? `${selected.taxPercentage}%` : null} />
              <DetailRow label="Tax Type" value={selected.taxType} />
              <DetailRow label="Tax ID" value={selected.taxId} mono />
              {selected.exemptionReason && <DetailRow label="Exemption Reason" value={selected.exemptionReason} />}
            </DetailSection>

            <DetailSection title="Accounting">
              <DetailRow label="Sales Account" value={selected.salesAccountName} />
              <DetailRow label="Sales Account ID" value={selected.salesAccountId} mono />
              <DetailRow label="Purchase Account" value={selected.purchaseAccountName} />
              <DetailRow label="Purchase Account ID" value={selected.purchaseAccountId} mono />
              {selected.inventoryAccountName && <DetailRow label="Inventory Account" value={selected.inventoryAccountName} />}
              {selected.inventoryAccountId && <DetailRow label="Inventory Account ID" value={selected.inventoryAccountId} mono />}
            </DetailSection>

            {selected.itemType === 'inventory' && (
              <DetailSection title="Inventory">
                <DetailRow label="Opening Stock" value={selected.openingStock != null ? String(selected.openingStock) : null} />
                <DetailRow label="Initial Stock Rate" value={fmtRate(selected.initialStockRate)} />
                <DetailRow label="Reorder Level" value={selected.reorderLevel != null ? String(selected.reorderLevel) : null} />
              </DetailSection>
            )}

            <DetailSection title="Zoho Metadata">
              <DetailRow label="Zoho Item ID" value={selected.zohoItemId} mono copyable />
              <DetailRow label="Created in Zoho" value={fmtDate(selected.zohoCreatedTime)} />
              <DetailRow label="Last Modified in Zoho" value={fmtDate(selected.zohoLastModifiedTime)} />
              <DetailRow label="Last Imported" value={fmtDateTime(selected.lastSyncedAt)} />
            </DetailSection>

            <DetailSection title="TradeNXT Product Mapping">
              <DetailRow label="Mapping Status" value={<MappingBadge mapped={!!selected.isMapped} />} />
              {!selected.isMapped && (
                <div className="py-2">
                  <a href="/zoho/product-mapping" className="inline-flex items-center gap-1.5 text-xs text-primary-600 hover:underline font-medium">
                    <ExternalLink className="h-3 w-3" /> Go to Product Mapping to link this item
                  </a>
                </div>
              )}
            </DetailSection>
          </>
        )}
      </Drawer>
    </div>
  )
}
