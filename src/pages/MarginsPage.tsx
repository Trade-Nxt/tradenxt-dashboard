import { useEffect, useState } from 'react'
import { api } from '@/services/api'
import { Percent, Plus, Trash2, AlertTriangle, Calculator } from 'lucide-react'

type Tab = 'category' | 'item' | 'client' | 'exceptions'

export default function MarginsPage() {
  const [tab, setTab] = useState<Tab>('category')

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Margin Engine</h1>
        <p className="text-gray-600">Configure category-wise margins, item overrides, client profiles, and review exceptions.</p>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex gap-6">
          {([
            { key: 'category', label: 'Category Margins' },
            { key: 'item', label: 'Item Overrides' },
            { key: 'client', label: 'Client Profiles' },
            { key: 'exceptions', label: 'Exception Report' },
          ] as { key: Tab; label: string }[]).map(t => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`pb-3 text-sm font-medium border-b-2 transition-colors ${tab === t.key ? 'border-primary-600 text-primary-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </div>

      {tab === 'category' && <CategoryMarginTab />}
      {tab === 'item' && <ItemOverrideTab />}
      {tab === 'client' && <ClientProfileTab />}
      {tab === 'exceptions' && <ExceptionReportTab />}
    </div>
  )
}

// ─── Category Margin Tab ──────────────────────────────────────────────────────

function CategoryMarginTab() {
  const [margins, setMargins] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [categories, setCategories] = useState<any[]>([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ categoryId: '', categoryName: '', marginMin: 8, marginMax: 15, marginDefault: 10, floorMin: 3 })
  const [catSearch, setCatSearch] = useState('')
  const [catDropdownOpen, setCatDropdownOpen] = useState(false)

  const fetchMargins = async () => {
    setLoading(true)
    try {
      const res = await api.get('/margins/category')
      setMargins(res.data.data || [])
    } catch {}
    setLoading(false)
  }

  const fetchCategories = async () => {
    try {
      const res = await api.get('/categories', { params: { limit: 500 } })
      const cats = res.data?.categories || res.data?.data?.categories || []
      const unique = [...new Map(cats.map((c: any) => [c.level1MainCategory, c])).values()]
      setCategories(unique)
    } catch {}
  }

  useEffect(() => { fetchMargins(); fetchCategories() }, [])

  const handleSave = async () => {
    try {
      await api.post('/margins/category', form)
      setShowForm(false)
      setForm({ categoryId: '', categoryName: '', marginMin: 8, marginMax: 15, marginDefault: 10, floorMin: 3 })
      setCatSearch('')
      fetchMargins()
    } catch (e: any) { alert(e.response?.data?.error || 'Failed to save') }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this category margin?')) return
    await api.delete(`/margins/category/${id}`)
    fetchMargins()
  }

  const handleCategorySelect = (cat: any) => {
    setForm({ ...form, categoryId: cat._id, categoryName: cat.level1MainCategory })
    setCatSearch(cat.level1MainCategory)
    setCatDropdownOpen(false)
  }

  const filteredCategories = categories.filter((c: any) =>
    c.level1MainCategory.toLowerCase().includes(catSearch.toLowerCase())
  )

  // Live preview calculation
  const [previewVendorPrice, setPreviewVendorPrice] = useState(100)
  const previewDisplay = previewVendorPrice * (1 + form.marginDefault / 100)
  const previewMarginAmt = previewDisplay - previewVendorPrice
  const previewPlatformFee = previewVendorPrice * 0.03
  const previewVendorPayable = previewVendorPrice - previewPlatformFee
  const previewGst = previewDisplay * 0.18
  const previewClientReceivable = previewDisplay + previewGst

  if (loading) return <div className="flex justify-center py-8"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" /></div>

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <p className="text-sm text-gray-500">{margins.length} categories configured</p>
        <button onClick={() => setShowForm(!showForm)} className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 text-sm font-medium">
          <Plus className="w-4 h-4" /> Add Category Margin
        </button>
      </div>

      {showForm && (
        <div className="card p-5 border border-primary-200 bg-primary-50 space-y-4">
          {/* Category Selector */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Category</label>
            <div className="relative">
              <input
                type="text"
                placeholder="Search or select a category..."
                value={catSearch}
                onChange={e => { setCatSearch(e.target.value); setCatDropdownOpen(true) }}
                onFocus={() => setCatDropdownOpen(true)}
                className="w-full px-3 py-2 border rounded-lg text-sm"
              />
              {catDropdownOpen && (
                <div className="absolute z-10 mt-1 w-full bg-white border rounded-lg shadow-lg max-h-48 overflow-y-auto">
                  {filteredCategories.length === 0 ? (
                    <p className="px-3 py-2 text-sm text-gray-400">No categories found</p>
                  ) : filteredCategories.map((c: any) => (
                    <button key={c._id} onClick={() => handleCategorySelect(c)} className="w-full text-left px-3 py-2 text-sm hover:bg-primary-50 hover:text-primary-700">
                      {c.level1MainCategory}
                    </button>
                  ))}
                </div>
              )}
            </div>
            {form.categoryName && <p className="text-xs text-primary-600 mt-1">Selected: {form.categoryName}</p>}
          </div>

          {/* Margin Fields with Labels */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Minimum Margin %</label>
              <input type="number" value={form.marginMin} onChange={e => setForm({ ...form, marginMin: +e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
              <p className="text-[10px] text-gray-400 mt-0.5">Lowest margin allowed for this category</p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Maximum Margin %</label>
              <input type="number" value={form.marginMax} onChange={e => setForm({ ...form, marginMax: +e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
              <p className="text-[10px] text-gray-400 mt-0.5">Highest margin allowed for this category</p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Default Margin %</label>
              <input type="number" value={form.marginDefault} onChange={e => setForm({ ...form, marginDefault: +e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
              <p className="text-[10px] text-gray-400 mt-0.5">Applied to all items in this category by default</p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Floor Margin %</label>
              <input type="number" value={form.floorMin} onChange={e => setForm({ ...form, floorMin: +e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
              <p className="text-[10px] text-gray-400 mt-0.5">Alert triggered if effective margin falls below this</p>
            </div>
          </div>

          {/* Live Preview */}
          <div className="bg-white border border-gray-200 rounded-lg p-3">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Live Preview</p>
            <div className="flex items-center gap-3 mb-3">
              <label className="text-xs font-medium text-gray-600">Vendor Price (₹):</label>
              <input
                type="number"
                value={previewVendorPrice}
                onChange={e => setPreviewVendorPrice(+e.target.value || 0)}
                className="w-28 px-2 py-1 border rounded text-sm"
                min={0}
              />
            </div>
            <div className="flex items-center flex-wrap gap-x-5 gap-y-2 text-sm">
              <span className="text-gray-600">Vendor Price: <strong>₹{previewVendorPrice}</strong></span>
              <span className="text-gray-400">→</span>
              <span className="text-gray-600">+ {form.marginDefault}% margin</span>
              <span className="text-gray-400">→</span>
              <span className="text-primary-700 font-bold">TradeNXT Price: ₹{previewDisplay.toFixed(2)}</span>
            </div>
            <div className="flex items-center flex-wrap gap-x-4 gap-y-2 text-sm mt-3 pt-3 border-t border-gray-100">
              <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-green-100 text-green-800 font-semibold text-xs">Margin Earned: ₹{previewMarginAmt.toFixed(2)}</span>
              <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-blue-100 text-blue-800 font-semibold text-xs">Client Pays: ₹{previewClientReceivable.toFixed(2)}</span>
              <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-violet-100 text-violet-800 font-semibold text-xs">Vendor Receives: ₹{previewVendorPayable.toFixed(2)}</span>
              <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-amber-100 text-amber-800 font-semibold text-xs">Platform Fee (3%): ₹{previewPlatformFee.toFixed(2)}</span>
            </div>
          </div>

          <div className="flex gap-2">
            <button onClick={handleSave} disabled={!form.categoryId} className="px-4 py-2 bg-green-500 rounded-lg text-sm hover:bg-green-600 disabled:bg-gray-200 disabled:cursor-not-allowed" style={{ color: '#000000', fontWeight: 700 }}>Save</button>
            <button onClick={() => { setShowForm(false); setCatSearch(''); setCatDropdownOpen(false) }} className="px-4 py-2 border text-gray-600 rounded-lg text-sm">Cancel</button>
          </div>
        </div>
      )}

      <div className="card overflow-hidden">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-gray-500">Category</th>
              <th className="px-4 py-3 text-center font-medium text-gray-500">Min %</th>
              <th className="px-4 py-3 text-center font-medium text-gray-500">Max %</th>
              <th className="px-4 py-3 text-center font-medium text-gray-500">Default %</th>
              <th className="px-4 py-3 text-center font-medium text-gray-500">Floor %</th>
              <th className="px-4 py-3 text-right font-medium text-gray-500">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {margins.map(m => (
              <tr key={m._id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium text-gray-900">{m.categoryName}</td>
                <td className="px-4 py-3 text-center text-gray-700">{m.marginMin}%</td>
                <td className="px-4 py-3 text-center text-gray-700">{m.marginMax}%</td>
                <td className="px-4 py-3 text-center font-semibold text-primary-700">{m.marginDefault}%</td>
                <td className="px-4 py-3 text-center text-gray-600">{m.floorMin}%</td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => handleDelete(m._id)} className="text-red-500 hover:text-red-700"><Trash2 className="w-4 h-4" /></button>
                </td>
              </tr>
            ))}
            {margins.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-400">No category margins configured yet</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ─── Item Override Tab ─────────────────────────────────────────────────────────

function ItemOverrideTab() {
  const [overrides, setOverrides] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ productId: '', overrideMargin: 10, reason: '', skipMrpCap: false })
  const [products, setProducts] = useState<any[]>([])
  const [allProducts, setAllProducts] = useState<any[]>([])
  const [search, setSearch] = useState('')
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [previewVendorPrice, setPreviewVendorPrice] = useState(100)

  const fetchOverrides = async () => {
    setLoading(true)
    try {
      const res = await api.get('/margins/item-override')
      setOverrides(res.data.data || [])
    } catch {}
    setLoading(false)
  }

  const fetchAllProducts = async () => {
    try {
      const res = await api.get('/products', { params: { limit: 200 } })
      setAllProducts(res.data?.products || [])
    } catch {}
  }

  useEffect(() => { fetchOverrides(); fetchAllProducts() }, [])

  const filteredProducts = allProducts.filter((p: any) =>
    p.name.toLowerCase().includes(search.toLowerCase()) || p.sku?.toLowerCase().includes(search.toLowerCase())
  )

  const handleProductSelect = (p: any) => {
    setForm({ ...form, productId: p._id })
    setSearch(`${p.name} (${p.sku})`)
    setDropdownOpen(false)
  }

  const handleSave = async () => {
    try {
      await api.post('/margins/item-override', form)
      setShowForm(false)
      setForm({ productId: '', overrideMargin: 10, reason: '', skipMrpCap: false })
      setSearch('')
      fetchOverrides()
    } catch (e: any) { alert(e.response?.data?.error || 'Failed to save') }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this override?')) return
    await api.delete(`/margins/item-override/${id}`)
    fetchOverrides()
  }

  // Live preview
  const previewDisplay = previewVendorPrice * (1 + form.overrideMargin / 100)
  const previewMargin = previewDisplay - previewVendorPrice
  const previewPlatformFee = previewVendorPrice * 0.03
  const previewVendorPayable = previewVendorPrice - previewPlatformFee
  const previewClientReceivable = previewDisplay + (previewDisplay * 0.18)

  if (loading) return <div className="flex justify-center py-8"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" /></div>

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <p className="text-sm text-gray-500">{overrides.length} item overrides</p>
        <button onClick={() => setShowForm(!showForm)} className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 text-sm font-medium">
          <Plus className="w-4 h-4" /> Add Override
        </button>
      </div>

      {showForm && (
        <div className="card p-5 border border-primary-200 bg-primary-50 space-y-4">
          {/* Product Selector */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Product</label>
            <div className="relative">
              <input
                type="text"
                placeholder="Search or select a product..."
                value={search}
                onChange={e => { setSearch(e.target.value); setDropdownOpen(true) }}
                onFocus={() => setDropdownOpen(true)}
                className="w-full px-3 py-2 border rounded-lg text-sm"
              />
              {dropdownOpen && (
                <div className="absolute z-10 mt-1 w-full bg-white border rounded-lg shadow-lg max-h-48 overflow-y-auto">
                  {filteredProducts.length === 0 ? (
                    <p className="px-3 py-2 text-sm text-gray-400">No products found</p>
                  ) : filteredProducts.slice(0, 30).map((p: any) => (
                    <button key={p._id} onClick={() => handleProductSelect(p)} className="w-full text-left px-3 py-2 text-sm hover:bg-primary-50 hover:text-primary-700">
                      {p.name} <span className="text-gray-400">({p.sku})</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            {form.productId && <p className="text-xs text-primary-600 mt-1">Selected: {search}</p>}
          </div>

          {/* Override Fields */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Override Margin %</label>
              <input type="number" value={form.overrideMargin} onChange={e => setForm({ ...form, overrideMargin: +e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
              <p className="text-[10px] text-gray-400 mt-0.5">This replaces the category default margin for this product</p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Reason</label>
              <input type="text" value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })} placeholder="e.g. High competition item" className="w-full px-3 py-2 border rounded-lg text-sm" />
              <p className="text-[10px] text-gray-400 mt-0.5">Why this product needs a custom margin</p>
            </div>
          </div>

          {/* Skip MRP Cap */}
          <div>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" checked={form.skipMrpCap} onChange={e => setForm({ ...form, skipMrpCap: e.target.checked })} className="w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500" />
              <span className="text-gray-700 font-medium">Skip MRP Cap</span>
              <span className="text-xs text-gray-400">(Allow display price above MRP×95%)</span>
            </label>
          </div>

          {/* Live Preview */}
          <div className="bg-white border border-gray-200 rounded-lg p-3">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Live Preview</p>
            <div className="flex items-center gap-3 mb-3">
              <label className="text-xs font-medium text-gray-600">Vendor Price (₹):</label>
              <input type="number" value={previewVendorPrice} onChange={e => setPreviewVendorPrice(+e.target.value || 0)} className="w-28 px-2 py-1 border rounded text-sm" min={0} />
            </div>
            <div className="flex items-center flex-wrap gap-x-5 gap-y-2 text-sm">
              <span className="text-gray-600">Vendor Price: <strong>₹{previewVendorPrice}</strong></span>
              <span className="text-gray-400">→</span>
              <span className="text-gray-600">+ {form.overrideMargin}% override</span>
              <span className="text-gray-400">→</span>
              <span className="text-primary-700 font-bold">TradeNXT Price: ₹{previewDisplay.toFixed(2)}</span>
            </div>
            <div className="flex items-center flex-wrap gap-x-4 gap-y-2 text-sm mt-3 pt-3 border-t border-gray-100">
              <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-green-100 text-green-800 font-semibold text-xs">Margin Earned: ₹{previewMargin.toFixed(2)}</span>
              <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-blue-100 text-blue-800 font-semibold text-xs">Client Pays: ₹{previewClientReceivable.toFixed(2)}</span>
              <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-violet-100 text-violet-800 font-semibold text-xs">Vendor Receives: ₹{previewVendorPayable.toFixed(2)}</span>
              <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-amber-100 text-amber-800 font-semibold text-xs">Platform Fee (3%): ₹{previewPlatformFee.toFixed(2)}</span>
            </div>
          </div>

          <div className="flex gap-2">
            <button onClick={handleSave} disabled={!form.productId} className="px-4 py-2 bg-green-500 rounded-lg text-sm hover:bg-green-600 disabled:bg-gray-200 disabled:cursor-not-allowed" style={{ color: '#000000', fontWeight: 700 }}>Save</button>
            <button onClick={() => { setShowForm(false); setSearch(''); setDropdownOpen(false) }} className="px-4 py-2 border text-gray-600 rounded-lg text-sm">Cancel</button>
          </div>
        </div>
      )}

      <div className="card overflow-hidden">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-gray-500">Product</th>
              <th className="px-4 py-3 text-center font-medium text-gray-500">Override Margin %</th>
              <th className="px-4 py-3 text-center font-medium text-gray-500">MRP Cap</th>
              <th className="px-4 py-3 text-left font-medium text-gray-500">Reason</th>
              <th className="px-4 py-3 text-right font-medium text-gray-500">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {overrides.map(o => (
              <tr key={o._id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium text-gray-900">{o.productId?.name || '—'} <span className="text-xs text-gray-400">({o.productId?.sku})</span></td>
                <td className="px-4 py-3 text-center font-semibold text-primary-700">{o.overrideMargin}%</td>
                <td className="px-4 py-3 text-center">
                  {o.skipMrpCap ? (
                    <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800">SKIPPED</span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">ACTIVE</span>
                  )}
                </td>
                <td className="px-4 py-3 text-gray-600">{o.reason || '—'}</td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => handleDelete(o._id)} className="text-red-500 hover:text-red-700"><Trash2 className="w-4 h-4" /></button>
                </td>
              </tr>
            ))}
            {overrides.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-400">No item overrides configured</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ─── Client Profile Tab ───────────────────────────────────────────────────────

function ClientProfileTab() {
  const [profiles, setProfiles] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ customerId: '', marginAdjustment: -2, reason: '' })
  const [customers, setCustomers] = useState<any[]>([])
  const [clientSearch, setClientSearch] = useState('')
  const [clientDropdownOpen, setClientDropdownOpen] = useState(false)
  const [previewVendorPrice, setPreviewVendorPrice] = useState(100)
  const [previewBaseMargin, setPreviewBaseMargin] = useState(10)

  const fetchProfiles = async () => {
    setLoading(true)
    try {
      const res = await api.get('/margins/client-profile')
      setProfiles(res.data.data || [])
    } catch {}
    setLoading(false)
  }

  const fetchCustomers = async () => {
    try {
      const res = await api.get('/customers', { params: { limit: 200, customerType: 'main_admin' } })
      setCustomers(res.data?.customers || [])
    } catch {}
  }

  useEffect(() => { fetchProfiles(); fetchCustomers() }, [])

  const filteredCustomers = customers.filter((c: any) =>
    c.companyName?.toLowerCase().includes(clientSearch.toLowerCase())
  )

  const handleClientSelect = (c: any) => {
    setForm({ ...form, customerId: c._id })
    setClientSearch(c.companyName)
    setClientDropdownOpen(false)
  }

  const handleSave = async () => {
    try {
      await api.post('/margins/client-profile', form)
      setShowForm(false)
      setForm({ customerId: '', marginAdjustment: -2, reason: '' })
      setClientSearch('')
      fetchProfiles()
    } catch (e: any) { alert(e.response?.data?.error || 'Failed to save') }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this client profile?')) return
    await api.delete(`/margins/client-profile/${id}`)
    fetchProfiles()
  }

  // Live preview
  const effectiveMargin = Math.max(0, previewBaseMargin + form.marginAdjustment)
  const previewDisplay = previewVendorPrice * (1 + effectiveMargin / 100)
  const previewMargin = previewDisplay - previewVendorPrice
  const previewPlatformFee = previewVendorPrice * 0.03
  const previewVendorPayable = previewVendorPrice - previewPlatformFee
  const previewClientReceivable = previewDisplay + (previewDisplay * 0.18)

  if (loading) return <div className="flex justify-center py-8"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" /></div>

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <p className="text-sm text-gray-500">{profiles.length} client profiles</p>
        <button onClick={() => setShowForm(!showForm)} className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 text-sm font-medium">
          <Plus className="w-4 h-4" /> Add Client Profile
        </button>
      </div>

      {showForm && (
        <div className="card p-5 border border-primary-200 bg-primary-50 space-y-4">
          {/* Client Selector */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Client</label>
            <div className="relative">
              <input
                type="text"
                placeholder="Search or select a client..."
                value={clientSearch}
                onChange={e => { setClientSearch(e.target.value); setClientDropdownOpen(true) }}
                onFocus={() => setClientDropdownOpen(true)}
                className="w-full px-3 py-2 border rounded-lg text-sm"
              />
              {clientDropdownOpen && (
                <div className="absolute z-10 mt-1 w-full bg-white border rounded-lg shadow-lg max-h-48 overflow-y-auto">
                  {filteredCustomers.length === 0 ? (
                    <p className="px-3 py-2 text-sm text-gray-400">No clients found</p>
                  ) : filteredCustomers.map((c: any) => (
                    <button key={c._id} onClick={() => handleClientSelect(c)} className="w-full text-left px-3 py-2 text-sm hover:bg-primary-50 hover:text-primary-700">
                      {c.companyName} <span className="text-gray-400">({c.customerCode})</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            {form.customerId && <p className="text-xs text-primary-600 mt-1">Selected: {clientSearch}</p>}
          </div>

          {/* Fields */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Margin Adjustment %</label>
              <input type="number" value={form.marginAdjustment} onChange={e => setForm({ ...form, marginAdjustment: +e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" max={0} />
              <p className="text-[10px] text-gray-400 mt-0.5">Negative value — reduces margin for this client (e.g. -2 means 2% discount on margin)</p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Reason</label>
              <input type="text" value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })} placeholder="e.g. Strategic enterprise client, high GMV" className="w-full px-3 py-2 border rounded-lg text-sm" />
              <p className="text-[10px] text-gray-400 mt-0.5">Justification for giving this client reduced margins</p>
            </div>
          </div>

          {/* Live Preview */}
          <div className="bg-white border border-gray-200 rounded-lg p-3">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Live Preview</p>
            <div className="flex items-center flex-wrap gap-3 mb-3">
              <div className="flex items-center gap-2">
                <label className="text-xs font-medium text-gray-600">Vendor Price (₹):</label>
                <input type="number" value={previewVendorPrice} onChange={e => setPreviewVendorPrice(+e.target.value || 0)} className="w-24 px-2 py-1 border rounded text-sm" min={0} />
              </div>
              <div className="flex items-center gap-2">
                <label className="text-xs font-medium text-gray-600">Category Base Margin %:</label>
                <input type="number" value={previewBaseMargin} onChange={e => setPreviewBaseMargin(+e.target.value || 0)} className="w-20 px-2 py-1 border rounded text-sm" min={0} />
              </div>
            </div>
            <div className="flex items-center flex-wrap gap-x-5 gap-y-2 text-sm">
              <span className="text-gray-600">Base: {previewBaseMargin}%</span>
              <span className="text-red-500 font-medium">{form.marginAdjustment}% adjustment</span>
              <span className="text-gray-400">=</span>
              <span className="text-primary-700 font-bold">Effective: {effectiveMargin}%</span>
              <span className="text-gray-400">→</span>
              <span className="text-primary-700 font-bold">TradeNXT Price: ₹{previewDisplay.toFixed(2)}</span>
            </div>
            <div className="flex items-center flex-wrap gap-x-4 gap-y-2 text-sm mt-3 pt-3 border-t border-gray-100">
              <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-green-100 text-green-800 font-semibold text-xs">Margin Earned: ₹{previewMargin.toFixed(2)}</span>
              <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-blue-100 text-blue-800 font-semibold text-xs">Client Pays: ₹{previewClientReceivable.toFixed(2)}</span>
              <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-violet-100 text-violet-800 font-semibold text-xs">Vendor Receives: ₹{previewVendorPayable.toFixed(2)}</span>
              <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-amber-100 text-amber-800 font-semibold text-xs">Platform Fee (3%): ₹{previewPlatformFee.toFixed(2)}</span>
            </div>
          </div>

          <div className="flex gap-2">
            <button onClick={handleSave} disabled={!form.customerId} className="px-4 py-2 bg-green-500 rounded-lg text-sm hover:bg-green-600 disabled:bg-gray-200 disabled:cursor-not-allowed" style={{ color: '#000000', fontWeight: 700 }}>Save</button>
            <button onClick={() => { setShowForm(false); setClientSearch(''); setClientDropdownOpen(false) }} className="px-4 py-2 border text-gray-600 rounded-lg text-sm">Cancel</button>
          </div>
        </div>
      )}

      <div className="card overflow-hidden">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-gray-500">Client</th>
              <th className="px-4 py-3 text-center font-medium text-gray-500">Margin Adjustment</th>
              <th className="px-4 py-3 text-left font-medium text-gray-500">Reason</th>
              <th className="px-4 py-3 text-right font-medium text-gray-500">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {profiles.map(p => (
              <tr key={p._id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium text-gray-900">{p.customerId?.companyName || '—'}</td>
                <td className="px-4 py-3 text-center font-semibold text-red-600">{p.marginAdjustment}%</td>
                <td className="px-4 py-3 text-gray-600">{p.reason || '—'}</td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => handleDelete(p._id)} className="text-red-500 hover:text-red-700"><Trash2 className="w-4 h-4" /></button>
                </td>
              </tr>
            ))}
            {profiles.length === 0 && (
              <tr><td colSpan={4} className="px-4 py-8 text-center text-gray-400">No client margin profiles configured</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ─── Exception Report Tab ─────────────────────────────────────────────────────

function ExceptionReportTab() {
  const [exceptions, setExceptions] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetch = async () => {
      setLoading(true)
      try {
        const res = await api.get('/margins/exceptions')
        setExceptions(res.data.data || [])
      } catch {}
      setLoading(false)
    }
    fetch()
  }, [])

  if (loading) return <div className="flex justify-center py-8"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" /></div>

  const suppressed = exceptions.filter(e => e.suppressed)
  const capped = exceptions.filter(e => e.capped && !e.suppressed)
  const lowMargin = exceptions.filter(e => !e.suppressed && !e.capped)

  return (
    <div className="space-y-4">
      <div className="bg-white border border-gray-200 rounded-lg p-4">
        <p className="text-sm text-gray-600 mb-3">Items where the margin engine could not apply full margin due to MRP limits or vendor pricing too close to MRP.</p>
        <div className="flex items-center flex-wrap gap-4">
          <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-red-100 text-red-800 font-semibold text-xs">{suppressed.length} Suppressed</span>
          <span className="text-[10px] text-gray-400">Item hidden from client — no margin room</span>
          <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-amber-100 text-amber-800 font-semibold text-xs">{capped.length} Capped</span>
          <span className="text-[10px] text-gray-400">Price capped at MRP×95% — margin compressed</span>
          <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-yellow-100 text-yellow-800 font-semibold text-xs">{lowMargin.length} Low Margin</span>
          <span className="text-[10px] text-gray-400">Effective margin below configured floor %</span>
        </div>
      </div>

      {exceptions.length === 0 ? (
        <div className="card p-12 text-center">
          <Calculator className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">No margin exceptions. All items are within configured bands.</p>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Product</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Category</th>
                <th className="px-4 py-3 text-right font-medium text-gray-500">Vendor Price</th>
                <th className="px-4 py-3 text-right font-medium text-gray-500">MRP</th>
                <th className="px-4 py-3 text-right font-medium text-gray-500">Display Price</th>
                <th className="px-4 py-3 text-center font-medium text-gray-500">Eff. Margin</th>
                <th className="px-4 py-3 text-center font-medium text-gray-500">Status</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Action Needed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {exceptions.map((e, i) => (
                <tr key={i} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{e.productName} <span className="text-xs text-gray-400">({e.sku})</span></td>
                  <td className="px-4 py-3 text-gray-600">{e.category}</td>
                  <td className="px-4 py-3 text-right text-gray-800">₹{e.vendorPrice}</td>
                  <td className="px-4 py-3 text-right text-gray-600">{e.mrp ? `₹${e.mrp}` : '—'}</td>
                  <td className="px-4 py-3 text-right font-medium text-gray-900">{e.displayPrice ? `₹${e.displayPrice}` : '—'}</td>
                  <td className="px-4 py-3 text-center font-semibold text-amber-600">{e.effectiveMargin != null ? `${e.effectiveMargin}%` : '—'}</td>
                  <td className="px-4 py-3 text-center">
                    {e.suppressed ? (
                      <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">Suppressed</span>
                    ) : e.capped ? (
                      <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800">Capped</span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">Low Margin</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-500">
                    {e.suppressed ? 'Find cheaper vendor or delist' : e.capped ? 'Negotiate lower vendor price' : 'Review if acceptable'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
