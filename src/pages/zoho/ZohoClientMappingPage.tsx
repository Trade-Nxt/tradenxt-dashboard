import { useState, useEffect, useCallback } from 'react'
import { Plus, Pencil, Trash2, X, Lightbulb, ArrowLeftRight, Users, Link2, Mail, Phone } from 'lucide-react'
import { zohoBooksApi, type ZohoClientMapping, type ZohoContact, fmtDateTime } from '@/services/zohoBooksService'
import {
  PageHeader, FilterBar, SearchInput, FilterSelect,
  DataTable, Th, Td, SkeletonRows, EmptyState, PaginationBar,
  StatusBadge, MappingBadge, GstBadge, CopyButton, RelativeTime,
  SummaryCard, ConfirmDialog, Toast,
} from '@/components/zoho/ZohoShared'

const COLS = 7

export default function ZohoClientMappingPage() {
  const [mappings, setMappings] = useState<ZohoClientMapping[]>([])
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

  const [tradeNxtClients, setTradeNxtClients] = useState<any[]>([])
  const [zohoContacts, setZohoContacts] = useState<ZohoContact[]>([])
  const [selectedClient, setSelectedClient] = useState('')
  const [selectedZoho, setSelectedZoho] = useState('')
  const [notes, setNotes] = useState('')
  const [clientSearch, setClientSearch] = useState('')
  const [zohoSearch, setZohoSearch] = useState('')
  const [suggestions, setSuggestions] = useState<ZohoContact[]>([])
  const [loadingSuggestions, setLoadingSuggestions] = useState(false)

  // Stats
  const [statsTotal, setStatsTotal] = useState<number | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await zohoBooksApi.getClientMappings({ page, limit: 20 })
      setMappings(res.data.mappings)
      setTotal(res.data.total)
      setPages(res.data.pages)
      setStatsTotal(res.data.total)
    } catch { setMappings([]) }
    finally { setLoading(false) }
  }, [page])

  useEffect(() => { load() }, [load])

  const loadFormData = async () => {
    const [clientsRes, zohoRes] = await Promise.all([
      zohoBooksApi.getUnmappedClients({ limit: 200 }),
      zohoBooksApi.getClients({ limit: 200, status: 'active' }),
    ])
    setTradeNxtClients(clientsRes.data.data)
    setZohoContacts(zohoRes.data.data)
  }

  const openCreate = async () => {
    setEditId(null); setSelectedClient(''); setSelectedZoho(''); setNotes('')
    setClientSearch(''); setZohoSearch(''); setSuggestions([])
    await loadFormData()
    setShowModal(true)
  }

  const openEdit = async (m: ZohoClientMapping) => {
    setEditId(m._id); setSelectedClient(m.tradeNxtClientId._id)
    setSelectedZoho(m.zohoContactId); setNotes(m.notes)
    setClientSearch(''); setZohoSearch(''); setSuggestions([])
    await loadFormData()
    setShowModal(true)
  }

  const fetchSuggestions = async (clientId: string) => {
    if (!clientId) return
    setLoadingSuggestions(true)
    try {
      const res = await zohoBooksApi.suggestClientMatches(clientId)
      setSuggestions(res.data.data)
    } catch { setSuggestions([]) }
    finally { setLoadingSuggestions(false) }
  }

  const handleSave = async () => {
    if (!selectedClient || !selectedZoho) return
    setSaving(true)
    try {
      if (editId) {
        await zohoBooksApi.updateClientMapping(editId, { zohoContactId: selectedZoho, notes })
      } else {
        await zohoBooksApi.createClientMapping({ tradeNxtClientId: selectedClient, zohoContactId: selectedZoho, notes })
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
      await zohoBooksApi.removeClientMapping(confirmRemove)
      setToast({ message: 'Mapping removed.', type: 'success' })
      setConfirmRemove(null)
      load()
    } catch (err: any) {
      setToast({ message: err.response?.data?.error || 'Failed to remove.', type: 'error' })
    } finally { setRemoving(false) }
  }

  const filteredClients = tradeNxtClients.filter(c =>
    !clientSearch || c.companyName?.toLowerCase().includes(clientSearch.toLowerCase()) ||
    c.customerCode?.toLowerCase().includes(clientSearch.toLowerCase())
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
        open={!!confirmRemove} title="Remove Client Mapping" danger loading={removing}
        message="This will deactivate the mapping. Neither the TradeNXT client nor the Zoho contact will be deleted. Invoice sync will require a new mapping."
        onConfirm={handleRemove} onCancel={() => setConfirmRemove(null)}
      />

      <PageHeader
        title="Client Mapping"
        description="Link TradeNXT clients to their corresponding Zoho Books customer contacts."
        action={
          <button onClick={openCreate} className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700 shadow-sm transition-colors">
            <Plus className="h-4 w-4" /> New Mapping
          </button>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        <SummaryCard label="Active Mappings" value={statsTotal ?? '—'} icon={ArrowLeftRight} color="text-primary-600" />
        <SummaryCard label="TradeNXT Clients" value={tradeNxtClients.length || '—'} icon={Users} color="text-gray-600" sub="Unmapped" />
        <SummaryCard label="Zoho Customers" value={zohoContacts.length || '—'} icon={Link2} color="text-emerald-600" sub="Available" />
      </div>

      <DataTable>
        <thead>
          <tr>
            <Th>TradeNXT Client</Th>
            <Th>Customer Code</Th>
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
            <EmptyState cols={COLS} icon={ArrowLeftRight} message="No client mappings yet. Create one to link TradeNXT clients to Zoho Books." />
          )}
          {!loading && mappings.map(m => (
            <tr key={m._id} className="hover:bg-gray-50/80 transition-colors">
              <Td>
                <p className="font-medium text-gray-900">{m.tradeNxtClientId?.companyName || '—'}</p>
                {m.tradeNxtClientId?.customerType && (
                  <p className="text-xs text-gray-400 capitalize">{m.tradeNxtClientId.customerType}</p>
                )}
              </Td>
              <Td><span className="font-mono text-xs text-gray-600">{m.tradeNxtClientId?.customerCode || '—'}</span></Td>
              <Td>
                {m.tradeNxtClientId?.gstin ? (
                  <div className="flex items-center gap-1">
                    <span className="font-mono text-xs text-gray-600">{m.tradeNxtClientId.gstin}</span>
                    <CopyButton value={m.tradeNxtClientId.gstin} />
                  </div>
                ) : <span className="text-gray-300 text-xs">—</span>}
              </Td>
              <Td>
                <p className="text-gray-800 font-medium">{m.zohoContactName || '—'}</p>
              </Td>
              <Td>
                <div className="flex items-center gap-1">
                  <span className="font-mono text-xs text-gray-500">{m.zohoContactId}</span>
                  <CopyButton value={m.zohoContactId} />
                </div>
              </Td>
              <Td><span className="text-xs text-gray-400"><RelativeTime date={m.updatedAt} /></span></Td>
              <Td>
                <div className="flex items-center gap-2">
                  <button onClick={() => openEdit(m)} className="p-1.5 rounded-lg text-gray-400 hover:text-primary-600 hover:bg-primary-50 transition-colors" title="Edit mapping">
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button onClick={() => setConfirmRemove(m._id)} className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors" title="Remove mapping">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </Td>
            </tr>
          ))}
        </tbody>
      </DataTable>
      <PaginationBar page={page} pages={pages} total={total} limit={20} onPage={setPage} />

      {/* Mapping Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <div>
                <h3 className="font-semibold text-gray-900">{editId ? 'Edit Client Mapping' : 'New Client Mapping'}</h3>
                <p className="text-xs text-gray-500 mt-0.5">Link a TradeNXT client to a Zoho Books customer contact</p>
              </div>
              <button onClick={() => setShowModal(false)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Step 1: TradeNXT Client */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                  1. Select TradeNXT Client *
                </label>
                <SearchInput value={clientSearch} onChange={setClientSearch} placeholder="Search clients…" className="mb-2" />
                <select
                  value={selectedClient}
                  onChange={e => { setSelectedClient(e.target.value); if (e.target.value) fetchSuggestions(e.target.value) }}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                  size={4}
                  disabled={!!editId}
                >
                  <option value="">Select a client…</option>
                  {filteredClients.map(c => (
                    <option key={c._id} value={c._id}>{c.companyName} {c.customerCode ? `(${c.customerCode})` : ''}</option>
                  ))}
                </select>
              </div>

              {/* Suggestions */}
              {(suggestions.length > 0 || loadingSuggestions) && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                  <p className="text-xs font-semibold text-amber-700 flex items-center gap-1.5 mb-3">
                    <Lightbulb className="h-3.5 w-3.5" /> Suggested matches — verify before selecting
                  </p>
                  {loadingSuggestions ? (
                    <p className="text-xs text-amber-600">Finding matches…</p>
                  ) : suggestions.map(s => (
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

              {/* Step 2: Zoho Contact */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                  2. Select Zoho Books Customer *
                </label>
                <SearchInput value={zohoSearch} onChange={setZohoSearch} placeholder="Search by name, GSTIN…" className="mb-2" />
                <select
                  value={selectedZoho}
                  onChange={e => setSelectedZoho(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                  size={5}
                >
                  <option value="">Select a Zoho customer…</option>
                  {filteredZoho.map(c => (
                    <option key={c.zohoContactId} value={c.zohoContactId}>
                      {c.contactName || c.companyName}{c.gstNo ? ` — ${c.gstNo}` : ''}{c.email ? ` — ${c.email}` : ''}
                    </option>
                  ))}
                </select>
              </div>

              {/* Selected Zoho contact preview */}
              {selectedZohoContact && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
                  <p className="text-xs font-semibold text-emerald-700 mb-2">Selected Zoho Contact</p>
                  <p className="font-medium text-gray-900">{selectedZohoContact.contactName || selectedZohoContact.companyName}</p>
                  <div className="flex flex-wrap gap-3 mt-1">
                    {selectedZohoContact.gstNo && <span className="font-mono text-xs text-gray-600">{selectedZohoContact.gstNo}</span>}
                    {selectedZohoContact.email && (
                      <span className="flex items-center gap-1 text-xs text-gray-500"><Mail className="h-3 w-3" />{selectedZohoContact.email}</span>
                    )}
                    {selectedZohoContact.phone && (
                      <span className="flex items-center gap-1 text-xs text-gray-500"><Phone className="h-3 w-3" />{selectedZohoContact.phone}</span>
                    )}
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
                  disabled={saving || !selectedClient || !selectedZoho}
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
