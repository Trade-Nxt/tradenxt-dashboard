import { useState, useEffect, useCallback } from 'react'
import { Plus, Pencil, Trash2, X, Lightbulb, Package, Boxes, CheckCircle, AlertCircle, Tag } from 'lucide-react'
import { zohoBooksApi, type ZohoItem, fmtRate } from '@/services/zohoBooksService'
import {
  PageHeader, FilterBar, SearchInput,
  DataTable, Th, Td, SkeletonRows, EmptyState, PaginationBar,
  SummaryCard, MappingBadge, CopyButton, RelativeTime,
  ConfirmDialog, Toast,
} from '@/components/zoho/ZohoShared'

const COLS = 8

type MappingRow = {
  tradeNxtProduct: { _id: string; name: string; sku: string; pricing?: { hsnCode?: string; gstRate?: number } } | null
  mapping: { _id: string; zohoItemId: string; zohoItemName: string; zohoItemSku: string; updatedAt: string; notes: string } | null
  zohoItem: ZohoItem | null
}

export default function ZohoProductMappingPage() {
  const [rows, setRows] = useState<MappingRow[]>([])
  const [total, setTotal] = useState(0)
  const [pages, setPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [filterMode, setFilterMode] = useState<'all' | 'mapped' | 'unmapped'>('all')
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null)
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null)
  const [removing, setRemoving] = useState(false)

  const [stats, setStats] = useState<{ totalProducts: number; totalZohoItems: number; mappedProducts: number; unmappedProducts: number } | null>(null)

  const [showModal, setShowModal] = useState(false)
  const [editMappingId, setEditMappingId] = useState<string | null>(null)
  const [selectedProduct, setSelectedProduct] = useState<MappingRow['tradeNxtProduct'] | null>(null)
  const [saving, setSaving] = useState(false)
  const [zohoSearch, setZohoSearch] = useState('')
  const [zohoItems, setZohoItems] = useState<ZohoItem[]>([])
  const [selectedZohoItemId, setSelectedZohoItemId] = useState('')
  const [notes, setNotes] = useState('')
  const [suggestions, setSuggestions] = useState<ZohoItem[]>([])
  const [loadingZohoItems, setLoadingZohoItems] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 350)
    return () => clearTimeout(t)
  }, [search])

  const loadStats = useCallback(async () => {
    try {
      const res = await zohoBooksApi.getProductMappingStats()
      setStats(res.data.data)
    } catch { /* silent */ }
  }, [])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await zohoBooksApi.getProductMappings({ page, limit: 20, search: debouncedSearch || undefined, filter: filterMode })
      setRows(res.data.mappings as MappingRow[])
      setTotal(res.data.total)
      setPages(res.data.pages)
    } catch { setRows([]) }
    finally { setLoading(false) }
  }, [page, debouncedSearch, filterMode])

  useEffect(() => { load(); loadStats() }, [load, loadStats])
  useEffect(() => { setPage(1) }, [debouncedSearch, filterMode])

  const loadZohoItems = async (q = '') => {
    setLoadingZohoItems(true)
    try {
      const res = await zohoBooksApi.getItems({ limit: 100, search: q || undefined, status: 'active' })
      setZohoItems(res.data.data)
    } catch { setZohoItems([]) }
    finally { setLoadingZohoItems(false) }
  }

  const openCreate = async (product: MappingRow['tradeNxtProduct']) => {
    setEditMappingId(null); setSelectedProduct(product)
    setSelectedZohoItemId(''); setNotes(''); setZohoSearch(''); setSuggestions([])
    await loadZohoItems()
    if (product?._id) {
      try {
        const res = await zohoBooksApi.suggestZohoItemsForProduct(product._id)
        setSuggestions(res.data.data)
      } catch { setSuggestions([]) }
    }
    setShowModal(true)
  }

  const openEdit = async (row: MappingRow) => {
    if (!row.mapping || !row.tradeNxtProduct) return
    setEditMappingId(row.mapping._id); setSelectedProduct(row.tradeNxtProduct)
    setSelectedZohoItemId(row.mapping.zohoItemId); setNotes(row.mapping.notes || '')
    setZohoSearch(''); setSuggestions([])
    await loadZohoItems()
    setShowModal(true)
  }

  const handleSave = async () => {
    if (!selectedProduct || !selectedZohoItemId) return
    setSaving(true)
    try {
      if (editMappingId) {
        await zohoBooksApi.updateProductMapping(editMappingId, { zohoItemId: selectedZohoItemId, notes })
      } else {
        await zohoBooksApi.createProductMapping({ tradeNxtProductId: selectedProduct._id, zohoItemId: selectedZohoItemId, notes })
      }
      setToast({ message: editMappingId ? 'Mapping updated.' : 'Mapping created.', type: 'success' })
      setShowModal(false)
      load(); loadStats()
    } catch (err: any) {
      setToast({ message: err.response?.data?.error || 'Failed to save mapping.', type: 'error' })
    } finally { setSaving(false) }
  }

  const handleRemove = async () => {
    if (!confirmRemove) return
    setRemoving(true)
    try {
      await zohoBooksApi.removeProductMapping(confirmRemove)
      setToast({ message: 'Mapping removed.', type: 'success' })
      setConfirmRemove(null)
      load(); loadStats()
    } catch (err: any) {
      setToast({ message: err.response?.data?.error || 'Failed to remove.', type: 'error' })
    } finally { setRemoving(false) }
  }

  const filteredZohoItems = zohoItems.filter(i =>
    !zohoSearch ||
    i.itemName.toLowerCase().includes(zohoSearch.toLowerCase()) ||
    (i.sku || '').toLowerCase().includes(zohoSearch.toLowerCase()) ||
    (i.hsnOrSac || '').includes(zohoSearch)
  )

  const selectedZohoItem = zohoItems.find(i => i.zohoItemId === selectedZohoItemId)

  return (
    <div className="space-y-5">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      <ConfirmDialog
        open={!!confirmRemove} title="Remove Product Mapping" danger loading={removing}
        message="This will deactivate the mapping. Invoice sync will be blocked for this product until a new mapping is created."
        onConfirm={handleRemove} onCancel={() => setConfirmRemove(null)}
      />

      <PageHeader
        title="Product Mapping"
        description="Map TradeNXT products to Zoho Books items. Required before syncing invoices."
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <SummaryCard label="TradeNXT Products" value={stats?.totalProducts} icon={Package} color="text-gray-700" />
        <SummaryCard label="Zoho Items" value={stats?.totalZohoItems} icon={Boxes} color="text-primary-600" />
        <SummaryCard label="Mapped" value={stats?.mappedProducts} icon={CheckCircle} color="text-emerald-600" />
        <SummaryCard label="Unmapped" value={stats?.unmappedProducts} icon={AlertCircle} color="text-amber-600" />
      </div>

      <FilterBar count={total} loading={loading}>
        <SearchInput value={search} onChange={setSearch} placeholder="Search product name or SKU…" className="flex-1 min-w-[220px]" />
        <div className="flex rounded-lg border border-gray-200 overflow-hidden text-sm bg-white">
          {(['all', 'mapped', 'unmapped'] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilterMode(f)}
              className={`px-4 py-2 capitalize font-medium transition-colors ${filterMode === f ? 'bg-primary-600 text-white' : 'text-gray-600 hover:bg-gray-50'}`}
            >
              {f}
            </button>
          ))}
        </div>
      </FilterBar>

      <DataTable>
        <thead>
          <tr>
            <Th>TradeNXT Product</Th>
            <Th>SKU</Th>
            <Th>HSN</Th>
            <Th>Zoho Item</Th>
            <Th>Zoho SKU</Th>
            <Th>Mapping</Th>
            <Th>Last Updated</Th>
            <Th>Actions</Th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50">
          {loading && <SkeletonRows cols={COLS} />}
          {!loading && rows.length === 0 && (
            <EmptyState cols={COLS} icon={Tag} message="No products found." />
          )}
          {!loading && rows.map((row, i) => {
            const product = row.tradeNxtProduct
            const mapping = row.mapping
            const zohoItem = row.zohoItem
            const isMapped = !!mapping

            return (
              <tr key={product?._id || i} className="hover:bg-gray-50/80 transition-colors">
                <Td>
                  <p className="font-medium text-gray-900 truncate max-w-[180px]">{product?.name || '—'}</p>
                </Td>
                <Td>
                  {product?.sku ? (
                    <div className="flex items-center gap-1">
                      <span className="font-mono text-xs text-gray-600">{product.sku}</span>
                      <CopyButton value={product.sku} />
                    </div>
                  ) : <span className="text-gray-300 text-xs">—</span>}
                </Td>
                <Td>
                  <span className="font-mono text-xs text-gray-600">{product?.pricing?.hsnCode || '—'}</span>
                </Td>
                <Td>
                  {zohoItem || mapping ? (
                    <div>
                      <p className="text-gray-800 font-medium truncate max-w-[160px]">{zohoItem?.itemName || mapping?.zohoItemName || '—'}</p>
                      {zohoItem?.taxName && <p className="text-xs text-gray-400">{zohoItem.taxName}{zohoItem.taxPercentage != null ? ` (${zohoItem.taxPercentage}%)` : ''}</p>}
                    </div>
                  ) : <span className="text-gray-300 text-xs">—</span>}
                </Td>
                <Td>
                  {(zohoItem?.sku || mapping?.zohoItemSku) ? (
                    <span className="font-mono text-xs text-gray-600">{zohoItem?.sku || mapping?.zohoItemSku}</span>
                  ) : <span className="text-gray-300 text-xs">—</span>}
                </Td>
                <Td><MappingBadge mapped={isMapped} /></Td>
                <Td><span className="text-xs text-gray-400"><RelativeTime date={mapping?.updatedAt} /></span></Td>
                <Td>
                  <div className="flex items-center gap-1.5">
                    {isMapped ? (
                      <>
                        <button onClick={() => openEdit(row)} className="p-1.5 rounded-lg text-gray-400 hover:text-primary-600 hover:bg-primary-50 transition-colors" title="Change mapping">
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button onClick={() => setConfirmRemove(mapping!._id)} className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors" title="Remove mapping">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => openCreate(product)}
                        className="flex items-center gap-1 px-2.5 py-1.5 text-xs bg-primary-600 text-white rounded-lg hover:bg-primary-700 font-medium transition-colors"
                      >
                        <Plus className="h-3 w-3" /> Map
                      </button>
                    )}
                  </div>
                </Td>
              </tr>
            )
          })}
        </tbody>
      </DataTable>
      <PaginationBar page={page} pages={pages} total={total} limit={20} onPage={setPage} />

      {/* Mapping Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <div>
                <h3 className="font-semibold text-gray-900">{editMappingId ? 'Change Product Mapping' : 'Map Product to Zoho Item'}</h3>
                <p className="text-xs text-gray-500 mt-0.5">Confirm the match carefully — this affects invoice sync</p>
              </div>
              <button onClick={() => setShowModal(false)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* TradeNXT product info */}
              {selectedProduct && (
                <div className="bg-gray-50 rounded-xl p-4">
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">TradeNXT Product</p>
                  <p className="font-semibold text-gray-900">{selectedProduct.name}</p>
                  <div className="flex flex-wrap gap-3 mt-1 text-xs text-gray-500">
                    {selectedProduct.sku && <span className="font-mono">SKU: {selectedProduct.sku}</span>}
                    {selectedProduct.pricing?.hsnCode && <span className="font-mono">HSN: {selectedProduct.pricing.hsnCode}</span>}
                    {selectedProduct.pricing?.gstRate != null && <span>GST: {selectedProduct.pricing.gstRate}%</span>}
                  </div>
                </div>
              )}

              {/* Suggestions */}
              {suggestions.length > 0 && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                  <p className="text-xs font-semibold text-amber-700 flex items-center gap-1.5 mb-3">
                    <Lightbulb className="h-3.5 w-3.5" /> Suggested matches — verify before selecting
                  </p>
                  {suggestions.map(s => (
                    <button
                      key={s.zohoItemId}
                      onClick={() => setSelectedZohoItemId(s.zohoItemId)}
                      className={`w-full text-left text-xs px-3 py-2 rounded-lg mb-1 transition-colors ${selectedZohoItemId === s.zohoItemId ? 'bg-amber-200 font-semibold' : 'hover:bg-amber-100'}`}
                    >
                      <span className="font-medium">{s.itemName}</span>
                      {s.sku && <span className="ml-2 font-mono text-amber-600">{s.sku}</span>}
                      {s.hsnOrSac && <span className="ml-2 text-amber-600">HSN: {s.hsnOrSac}</span>}
                      {s.taxName && <span className="ml-2 text-amber-600">{s.taxName}</span>}
                    </button>
                  ))}
                </div>
              )}

              {/* Zoho item search */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Select Zoho Books Item *</label>
                <SearchInput
                  value={zohoSearch}
                  onChange={v => { setZohoSearch(v); loadZohoItems(v) }}
                  placeholder="Search by name, SKU, or HSN…"
                  className="mb-2"
                />
                {loadingZohoItems ? (
                  <p className="text-xs text-gray-400 px-1 py-2">Loading items…</p>
                ) : (
                  <select
                    value={selectedZohoItemId}
                    onChange={e => setSelectedZohoItemId(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                    size={6}
                  >
                    <option value="">Select a Zoho item…</option>
                    {filteredZohoItems.map(item => (
                      <option key={item.zohoItemId} value={item.zohoItemId}>
                        {item.itemName}{item.sku ? ` (${item.sku})` : ''}{item.hsnOrSac ? ` — HSN: ${item.hsnOrSac}` : ''}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Selected item preview */}
              {selectedZohoItem && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
                  <p className="text-xs font-semibold text-emerald-700 mb-2">Selected Zoho Item</p>
                  <p className="font-semibold text-gray-900">{selectedZohoItem.itemName}</p>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1 mt-2 text-xs text-gray-600">
                    {selectedZohoItem.sku && <span>SKU: <span className="font-mono">{selectedZohoItem.sku}</span></span>}
                    {selectedZohoItem.hsnOrSac && <span>HSN/SAC: <span className="font-mono">{selectedZohoItem.hsnOrSac}</span></span>}
                    {selectedZohoItem.salesRate && <span>Sales Rate: {fmtRate(selectedZohoItem.salesRate)}</span>}
                    {selectedZohoItem.purchaseRate && <span>Purchase Rate: {fmtRate(selectedZohoItem.purchaseRate)}</span>}
                    {selectedZohoItem.taxName && <span>Tax: {selectedZohoItem.taxName}{selectedZohoItem.taxPercentage != null ? ` (${selectedZohoItem.taxPercentage}%)` : ''}</span>}
                    {selectedZohoItem.unit && <span>Unit: {selectedZohoItem.unit}</span>}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Notes (optional)</label>
                <input value={notes} onChange={e => setNotes(e.target.value)} placeholder="Add a note about this mapping…"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
              </div>

              <div className="flex justify-end gap-3 pt-2 border-t border-gray-100">
                <button onClick={() => setShowModal(false)} className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900 rounded-lg hover:bg-gray-50">Cancel</button>
                <button
                  onClick={handleSave}
                  disabled={saving || !selectedZohoItemId}
                  className="px-5 py-2 text-sm bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 font-medium transition-colors"
                >
                  {saving ? 'Saving…' : 'Save Mapping'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
