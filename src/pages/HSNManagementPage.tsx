import { useEffect, useState } from 'react'
import { Plus, Pencil, Search, X, Hash } from 'lucide-react'
import { hsnApi } from '@/services/api'

const GST_OPTIONS = [0, 5, 12, 18, 28]

interface HSNRecord {
  _id: string; hsnCode: string; description: string; gstRate: number; category?: string; isActive: boolean
}

export default function HSNManagementPage() {
  const [data, setData] = useState<HSNRecord[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterCategory, setFilterCategory] = useState('')
  const [filterGst, setFilterGst] = useState<string>('')
  const [filterActive, setFilterActive] = useState<string>('')
  const [modal, setModal] = useState<HSNRecord | 'new' | null>(null)
  const [form, setForm] = useState({ hsnCode: '', description: '', gstRate: 18, category: '' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const limit = 20

  const fetchData = async () => {
    setLoading(true)
    try {
      const params: any = { page, limit }
      if (filterCategory) params.category = filterCategory
      if (filterGst) params.gstRate = Number(filterGst)
      if (filterActive) params.isActive = filterActive
      const res = await hsnApi.getAll(params)
      let items = res.data.data || []
      if (search.trim()) {
        const q = search.toLowerCase()
        items = items.filter((h: HSNRecord) => h.hsnCode.includes(q) || h.description.toLowerCase().includes(q))
      }
      setData(items)
      setTotal(res.data.pagination?.total || items.length)
    } catch { setData([]) }
    finally { setLoading(false) }
  }

  useEffect(() => { fetchData() }, [page, filterCategory, filterGst, filterActive])

  const openNew = () => { setForm({ hsnCode: '', description: '', gstRate: 18, category: '' }); setError(''); setModal('new') }
  const openEdit = (h: HSNRecord) => { setForm({ hsnCode: h.hsnCode, description: h.description, gstRate: h.gstRate, category: h.category || '' }); setError(''); setModal(h) }

  const handleSave = async () => {
    if (!form.hsnCode || !form.description) { setError('HSN Code and Description are required'); return }
    setSaving(true); setError('')
    try {
      if (modal === 'new') {
        await hsnApi.create({ hsnCode: form.hsnCode, description: form.description, gstRate: form.gstRate, category: form.category || undefined })
      } else if (modal) {
        await hsnApi.update(modal._id, { description: form.description, gstRate: form.gstRate, category: form.category || undefined })
      }
      setModal(null); fetchData()
    } catch (e: any) { setError(e.response?.data?.message || 'Failed to save') }
    finally { setSaving(false) }
  }

  const toggleActive = async (h: HSNRecord) => {
    try { await hsnApi.update(h._id, { isActive: !h.isActive }); fetchData() } catch {}
  }

  const pages = Math.ceil(total / limit)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary-100 flex items-center justify-center">
            <Hash className="w-5 h-5 text-primary-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">HSN Codes</h1>
            <p className="text-sm text-gray-500">Manage HSN codes and GST rates</p>
          </div>
        </div>
        <button onClick={openNew} className="btn-primary flex items-center gap-2 text-sm">
          <Plus className="w-4 h-4" /> Add HSN Code
        </button>
      </div>

      {/* Filters */}
      <div className="card p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => e.key === 'Enter' && fetchData()}
            placeholder="Search HSN code or description…" className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm" />
        </div>
        <select value={filterGst} onChange={e => { setFilterGst(e.target.value); setPage(1) }} className="border border-gray-200 rounded-lg px-3 py-2 text-sm">
          <option value="">All GST Rates</option>
          {GST_OPTIONS.map(g => <option key={g} value={g}>{g}%</option>)}
        </select>
        <select value={filterActive} onChange={e => { setFilterActive(e.target.value); setPage(1) }} className="border border-gray-200 rounded-lg px-3 py-2 text-sm">
          <option value="">All Status</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                {['HSN Code', 'Description', 'GST Rate', 'Category', 'Status', 'Actions'].map(h => (
                  <th key={h} className="px-5 py-3 text-left text-[11px] font-semibold text-gray-400 uppercase tracking-widest">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                <tr><td colSpan={6} className="px-5 py-10 text-center text-sm text-gray-400">Loading…</td></tr>
              ) : data.length === 0 ? (
                <tr><td colSpan={6} className="px-5 py-10 text-center text-sm text-gray-400">No HSN codes found</td></tr>
              ) : data.map(h => (
                <tr key={h._id} className="hover:bg-gray-50/50">
                  <td className="px-5 py-3 text-sm font-mono font-semibold text-gray-900">{h.hsnCode}</td>
                  <td className="px-5 py-3 text-sm text-gray-700">{h.description}</td>
                  <td className="px-5 py-3"><span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-semibold">{h.gstRate}%</span></td>
                  <td className="px-5 py-3 text-sm text-gray-500">{h.category || '—'}</td>
                  <td className="px-5 py-3">
                    <button onClick={() => toggleActive(h)} className={`text-xs font-semibold px-2.5 py-1 rounded-full ${h.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-500'}`}>
                      {h.isActive ? 'Active' : 'Inactive'}
                    </button>
                  </td>
                  <td className="px-5 py-3">
                    <button onClick={() => openEdit(h)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600">
                      <Pencil className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {pages > 1 && (
          <div className="px-5 py-3 border-t border-gray-100 flex items-center justify-between text-sm text-gray-500">
            <span>Page {page} of {pages} ({total} total)</span>
            <div className="flex gap-2">
              <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="px-3 py-1 border rounded disabled:opacity-40">Prev</button>
              <button disabled={page >= pages} onClick={() => setPage(p => p + 1)} className="px-3 py-1 border rounded disabled:opacity-40">Next</button>
            </div>
          </div>
        )}
      </div>

      {/* Modal */}
      {modal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-bold text-gray-900">{modal === 'new' ? 'Add HSN Code' : 'Edit HSN Code'}</h3>
              <button onClick={() => setModal(null)} className="p-1 rounded-lg hover:bg-gray-100"><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            {error && <div className="bg-red-50 border border-red-200 rounded-lg px-3 py-2 text-sm text-red-600 mb-4">{error}</div>}
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">HSN Code *</label>
                <input value={form.hsnCode} onChange={e => setForm({ ...form, hsnCode: e.target.value })} disabled={modal !== 'new'}
                  placeholder="e.g. 84715000" className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm disabled:bg-gray-50" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Description *</label>
                <input value={form.description} onChange={e => setForm({ ...form, description: e.target.value })}
                  placeholder="e.g. Laptops and notebooks" className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">GST Rate *</label>
                <select value={form.gstRate} onChange={e => setForm({ ...form, gstRate: Number(e.target.value) })}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm">
                  {GST_OPTIONS.map(g => <option key={g} value={g}>{g}%</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Category</label>
                <input value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}
                  placeholder="e.g. Electronics" className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm" />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setModal(null)} className="flex-1 btn-secondary">Cancel</button>
              <button onClick={handleSave} disabled={saving} className="flex-1 btn-primary disabled:opacity-50">
                {saving ? 'Saving…' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
