import { useState, useEffect, useCallback } from 'react'
import { Plus, Pencil, Trash2, X, Lightbulb, ArrowLeftRight, Store, Link2, Mail, Phone } from 'lucide-react'
import { zohoBooksApi, type ZohoVendorMapping, type ZohoContact, fmtDateTime } from '@/services/zohoBooksService'
import {
  PageHeader, FilterBar, SearchInput,
  DataTable, Th, Td, SkeletonRows, EmptyState, PaginationBar,
  StatusBadge, GstBadge, CopyButton, RelativeTime,
  SummaryCard, ConfirmDialog, Toast,
} from '@/components/zoho/ZohoShared'

const COLS = 7

export default function ZohoVendorMappingPage() {
  const [mappings, setMappings] = useState<ZohoVendorMapping[]>([])
  const [total, setTotal] = useState(0)
  const [pages, setPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null)
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null)
  const [removing, setRemoving] = useState(false)

  const [showModal, setShowModal] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const [tradeNxtVendors, setTradeNxtVendors] = useState<any[]>([])
  const [zohoContacts, setZohoContacts] = useState<ZohoContact[]>([])
  const [selectedVendor, setSelectedVendor] = useState('')
  const [selectedZoho, setSelectedZoho] = useState('')
  const [notes, setNotes] = useState('')
  const [vendorSearch, setVendorSearch] = useState('')
  const [zohoSearch, setZohoSearch] = useState('')
  const [suggestions, setSuggestions] = useState<ZohoContact[]>([])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await zohoBooksApi.getVendorMappings({ page, limit: 20 })
      setMappings(res.data.mappings)
      setTotal(res.data.total)
      setPages(res.data.pages)
    } catch { setMappings([]) }
    finally { setLoading(false) }
  }, [page])

  useEffect(() => { load() }, [load])

  const loadFormData = async () => {
    const [vendorsRes, zohoRes] = await Promise.all([
      zohoBooksApi.getUnmappedVendors({ limit: 200 }),
      zohoBooksApi.getVendors({ limit: 200, status: 'active' }),
    ])
    setTradeNxtVendors(vendorsRes.data.data)
    setZohoContacts(zohoRes.data.data)
  }

  const openCreate = async () => {
    setEditId(null); setSelectedVendor(''); setSelectedZoho(''); setNotes('')
    setVendorSearch(''); setZohoSearch(''); setSuggestions([])
    await loadFormData()
    setShowModal(true)
  }

  const openEdit = async (m: ZohoVendorMapping) => {
    setEditId(m._id); setSelectedVendor(m.tradeNxtVendorId._id)
    setSelectedZoho(m.zohoContactId); setNotes(m.notes)
    setVendorSearch(''); setZohoSearch(''); setSuggestions([])
    await loadFormData()
    setShowModal(true)
  }

  const fetchSuggestions = async (vendorId: string) => {
    if (!vendorId) return
    try {
      const res = await zohoBooksApi.suggestVendorMatches(vendorId)
      setSuggestions(res.data.data)
    } catch { setSuggestions([]) }
  }

  const handleSave = async () => {
    if (!selectedVendor || !selectedZoho) return
    setSaving(true)
    try {
      if (editId) {
        await zohoBooksApi.updateVendorMapping(editId, { zohoContactId: selectedZoho, notes })
      } else {
        await zohoBooksApi.createVendorMapping({ tradeNxtVendorId: selectedVendor, zohoContactId: selectedZoho, notes })
      }
      setToast({ message: editId ? 'Mapping updated.' : 'Mapping created.', type: 'success' })
      setShowModal(false)
      load()
    } catch (err: any) {
      setToast({ message: err.response?.data?.error || 'Failed to save mapping.', type: 'error' })
    } finally { setSaving(false) }
  }

  const handleRemove = async () => {
    if (!confirmRemove) return
    setRemoving(true)
    try {
      await zohoBooksApi.removeVendorMapping(confirmRemove)
      setToast({ message: 'Mapping removed.', type: 'success' })
      setConfirmRemove(null)
      load()
    } catch (err: any) {
      setToast({ message: err.response?.data?.error || 'Failed to remove.', type: 'error' })
    } finally { setRemoving(false) }
  }

  const filteredVendors = tradeNxtVendors.filter(v =>
    !vendorSearch || v.companyName?.toLowerCase().includes(vendorSearch.toLowerCase()) ||
    v.vendorCode?.toLowerCase().includes(vendorSearch.toLowerCase())
  )

  const filteredZoho = zohoContacts.filter(c =>
    !zohoSearch || c.contactName?.toLowerCase().includes(zohoSearch.toLowerCase()) ||
    c.companyName?.toLowerCase().includes(zohoSearch.toLowerCase()) ||
    c.gstNo?.toLowerCase().includes(zohoSearch.toLowerCase())
  )

  const selectedZohoContact = zohoContacts.find(c => c.zohoContactId === selectedZoho)

  return (
    <div className="space-y-5">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      <ConfirmDialog
        open={!!confirmRemove} title="Remove Vendor Mapping" danger loading={removing}
        message="This will deactivate the mapping. Neither the TradeNXT vendor nor the Zoho contact will be deleted. Invoice sync will require a new mapping."
        onConfirm={handleRemove} onCancel={() => setConfirmRemove(null)}
      />

      <PageHeader
        title="Vendor Mapping"
        description="Link TradeNXT vendors to their corresponding Zoho Books vendor contacts."
        action={
          <button onClick={openCreate} className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700 shadow-sm transition-colors">
            <Plus className="h-4 w-4" /> New Mapping
          </button>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        <SummaryCard label="Active Mappings" value={total} icon={ArrowLeftRight} color="text-primary-600" />
        <SummaryCard label="Unmapped Vendors" value={tradeNxtVendors.length || '—'} icon={Store} color="text-amber-600" sub="Awaiting mapping" />
        <SummaryCard label="Zoho Vendors" value={zohoContacts.length || '—'} icon={Link2} color="text-emerald-600" sub="Available" />
      </div>

      <DataTable>
        <thead>
          <tr>
            <Th>TradeNXT Vendor</Th>
            <Th>Vendor Code</Th>
            <Th>GSTIN</Th>
            <Th>Zoho Contact</Th>
            <Th>Zoho Contact ID</Th>
            <Th>Last Updated</Th>
            <Th>Actions</Th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50">
          {loading && <SkeletonRows cols={COLS} />}
          {!loading && mappings.length === 0 && (
            <EmptyState cols={COLS} icon={ArrowLeftRight} message="No vendor mappings yet. Create one to link TradeNXT vendors to Zoho Books." />
          )}
          {!loading && mappings.map(m => (
            <tr key={m._id} className="hover:bg-gray-50/80 transition-colors">
              <Td><p className="font-medium text-gray-900">{m.tradeNxtVendorId?.companyName || '—'}</p></Td>
              <Td><span className="font-mono text-xs text-gray-600">{m.tradeNxtVendorId?.vendorCode || '—'}</span></Td>
              <Td>
                {m.tradeNxtVendorId?.gstin ? (
                  <div className="flex items-center gap-1">
                    <span className="font-mono text-xs text-gray-600">{m.tradeNxtVendorId.gstin}</span>
                    <CopyButton value={m.tradeNxtVendorId.gstin} />
                  </div>
                ) : <span className="text-gray-300 text-xs">—</span>}
              </Td>
              <Td><p className="text-gray-800 font-medium">{m.zohoContactName || '—'}</p></Td>
              <Td>
                <div className="flex items-center gap-1">
                  <span className="font-mono text-xs text-gray-500">{m.zohoContactId}</span>
                  <CopyButton value={m.zohoContactId} />
                </div>
              </Td>
              <Td><span className="text-xs text-gray-400"><RelativeTime date={m.updatedAt} /></span></Td>
              <Td>
                <div className="flex items-center gap-2">
                  <button onClick={() => openEdit(m)} className="p-1.5 rounded-lg text-gray-400 hover:text-primary-600 hover:bg-primary-50 transition-colors">
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button onClick={() => setConfirmRemove(m._id)} className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </Td>
            </tr>
          ))}
        </tbody>
      </DataTable>
      <PaginationBar page={page} pages={pages} total={total} limit={20} onPage={setPage} />

      {showModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <div>
                <h3 className="font-semibold text-gray-900">{editId ? 'Edit Vendor Mapping' : 'New Vendor Mapping'}</h3>
                <p className="text-xs text-gray-500 mt-0.5">Link a TradeNXT vendor to a Zoho Books vendor contact</p>
              </div>
              <button onClick={() => setShowModal(false)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">1. Select TradeNXT Vendor *</label>
                <SearchInput value={vendorSearch} onChange={setVendorSearch} placeholder="Search vendors…" className="mb-2" />
                <select
                  value={selectedVendor}
                  onChange={e => { setSelectedVendor(e.target.value); if (e.target.value) fetchSuggestions(e.target.value) }}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                  size={4}
                  disabled={!!editId}
                >
                  <option value="">Select a vendor…</option>
                  {filteredVendors.map(v => (
                    <option key={v._id} value={v._id}>{v.companyName} {v.vendorCode ? `(${v.vendorCode})` : ''}</option>
                  ))}
                </select>
              </div>

              {suggestions.length > 0 && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                  <p className="text-xs font-semibold text-amber-700 flex items-center gap-1.5 mb-3">
                    <Lightbulb className="h-3.5 w-3.5" /> Suggested matches — verify before selecting
                  </p>
                  {suggestions.map(s => (
                    <button
                      key={s.zohoContactId}
                      onClick={() => setSelectedZoho(s.zohoContactId)}
                      className={`w-full text-left text-xs px-3 py-2 rounded-lg mb-1 transition-colors ${selectedZoho === s.zohoContactId ? 'bg-amber-200 font-semibold' : 'hover:bg-amber-100'}`}
                    >
                      <span className="font-medium">{s.contactName || s.companyName}</span>
                      {s.gstNo && <span className="ml-2 font-mono text-amber-600">{s.gstNo}</span>}
                      {s.email && <span className="ml-2 text-amber-600">{s.email}</span>}
                    </button>
                  ))}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">2. Select Zoho Books Vendor *</label>
                <SearchInput value={zohoSearch} onChange={setZohoSearch} placeholder="Search by name, GSTIN…" className="mb-2" />
                <select
                  value={selectedZoho}
                  onChange={e => setSelectedZoho(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                  size={5}
                >
                  <option value="">Select a Zoho vendor…</option>
                  {filteredZoho.map(c => (
                    <option key={c.zohoContactId} value={c.zohoContactId}>
                      {c.contactName || c.companyName}{c.gstNo ? ` — ${c.gstNo}` : ''}{c.email ? ` — ${c.email}` : ''}
                    </option>
                  ))}
                </select>
              </div>

              {selectedZohoContact && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
                  <p className="text-xs font-semibold text-emerald-700 mb-2">Selected Zoho Contact</p>
                  <p className="font-medium text-gray-900">{selectedZohoContact.contactName || selectedZohoContact.companyName}</p>
                  <div className="flex flex-wrap gap-3 mt-1">
                    {selectedZohoContact.gstNo && <span className="font-mono text-xs text-gray-600">{selectedZohoContact.gstNo}</span>}
                    {selectedZohoContact.email && <span className="flex items-center gap-1 text-xs text-gray-500"><Mail className="h-3 w-3" />{selectedZohoContact.email}</span>}
                    {selectedZohoContact.phone && <span className="flex items-center gap-1 text-xs text-gray-500"><Phone className="h-3 w-3" />{selectedZohoContact.phone}</span>}
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <GstBadge gstTreatment={selectedZohoContact.gstTreatment} />
                    <StatusBadge status={selectedZohoContact.status} />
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
                  disabled={saving || !selectedVendor || !selectedZoho}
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
