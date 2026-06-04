import { useEffect, useState, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Plus, X, Save, MapPin, Package, Zap, Settings } from 'lucide-react'
import { vendorsApi, categoriesApi } from '@/services/api'
import { useNotification } from '@/hooks/useNotification'

const PRICING_TIERS = ['competitive', 'standard', 'premium']
const INDIAN_STATES = [
  'Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Goa','Gujarat',
  'Haryana','Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh',
  'Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab',
  'Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh',
  'Uttarakhand','West Bengal','Delhi','Jammu and Kashmir','Ladakh',
]

const getCatLabel = (c: any) =>
  [c.level1MainCategory, c.level2SubCategory, c.level3ProductType].filter(Boolean).join(' > ')

export default function VendorMappingPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { notify, NotificationBanner } = useNotification()
  const searchTimer = useRef<any>(null)

  const [vendor, setVendor] = useState<any>(null)
  const [mapping, setMapping] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [selectedCategories, setSelectedCategories] = useState<{ categoryId: string; categoryName: string; isActive: boolean }[]>([])
  const [catSearch, setCatSearch] = useState('')
  const [searchResults, setSearchResults] = useState<any[]>([])
  const [searching, setSearching] = useState(false)
  const [showDropdown, setShowDropdown] = useState(false)

  const [allIndia, setAllIndia] = useState(true)
  const [selectedStates, setSelectedStates] = useState<string[]>([])
  const [cities, setCities] = useState('')
  const [pincodes, setPincodes] = useState('')
  const [leadTimeDays, setLeadTimeDays] = useState(7)
  const [minOrderValue, setMinOrderValue] = useState(0)
  const [pricingTier, setPricingTier] = useState('standard')
  const [maxOrdersPerDay, setMaxOrdersPerDay] = useState(50)
  const [maxValuePerDay, setMaxValuePerDay] = useState(1000000)
  const [isActive, setIsActive] = useState(true)

  useEffect(() => { if (id) loadAll() }, [id])

  const loadAll = async () => {
    try {
      const [vRes, mRes] = await Promise.all([
        vendorsApi.getById(id!),
        vendorsApi.getMapping(id!),
      ])
      const v = vRes.data.data || vRes.data
      const m = mRes.data.data

      setVendor(v)
      setMapping(m)

      // Resolve category names — backend populates level fields via populate()
      // If somehow still a raw ID, fetch individually
      const resolved = await Promise.all(
        (m.categories || []).map(async (c: any) => {
          const cat = c.categoryId
          if (cat?.level3ProductType) {
            return { categoryId: cat._id.toString(), categoryName: getCatLabel(cat), isActive: c.isActive ?? true }
          }
          const rawId = cat?._id || cat
          const idStr = typeof rawId === 'object' ? rawId.toString() : String(rawId)
          try {
            const r = await categoriesApi.getById(idStr)
            return { categoryId: idStr, categoryName: getCatLabel(r.data), isActive: c.isActive ?? true }
          } catch {
            return { categoryId: idStr, categoryName: idStr, isActive: c.isActive ?? true }
          }
        })
      )
      setSelectedCategories(resolved)

      setAllIndia(m.serviceableLocations?.allIndia ?? true)
      setSelectedStates(m.serviceableLocations?.states || [])
      setCities((m.serviceableLocations?.cities || []).join(', '))
      setPincodes((m.serviceableLocations?.pincodes || []).join(', '))
      setLeadTimeDays(m.leadTimeDays || 7)
      setMinOrderValue(m.minimumOrderValue || 0)
      setPricingTier(m.pricingTier || 'standard')
      setMaxOrdersPerDay(m.capacity?.maxOrdersPerDay || 50)
      setMaxValuePerDay(m.capacity?.maxOrderValuePerDay || 1000000)
      setIsActive(m.isActive ?? true)
    } catch (e: any) {
      notify.error(e.response?.data?.error || 'Failed to load mapping')
    } finally {
      setLoading(false)
    }
  }

  // Debounced API search
  const handleCatSearchChange = (val: string) => {
    setCatSearch(val)
    clearTimeout(searchTimer.current)
    if (!val.trim()) { setSearchResults([]); setShowDropdown(false); return }
    setSearching(true)
    setShowDropdown(true)
    searchTimer.current = setTimeout(async () => {
      try {
        const res = await categoriesApi.getAll({ search: val, limit: 30 })
        const cats = res.data.data?.categories || []
        setSearchResults(cats.filter((c: any) => !selectedCategories.some(sc => sc.categoryId === c._id)))
      } catch {
        setSearchResults([])
      } finally {
        setSearching(false)
      }
    }, 300)
  }

  const addCategory = (cat: any) => {
    if (selectedCategories.some(c => c.categoryId === cat._id)) return
    setSelectedCategories(prev => [...prev, { categoryId: cat._id, categoryName: getCatLabel(cat), isActive: true }])
    setCatSearch('')
    setSearchResults([])
    setShowDropdown(false)
  }

  const handleSelectAll = async () => {
    setSaving(false)
    try {
      const res = await categoriesApi.getAll({ limit: 1000 })
      const cats: any[] = res.data.data?.categories || []
      setSelectedCategories(cats.map(c => ({ categoryId: c._id, categoryName: getCatLabel(c), isActive: true })))
    } catch {
      notify.error('Failed to fetch all categories')
    }
  }

  const handleClearAll = () => setSelectedCategories([])

  const removeCategory = (catId: string) =>
    setSelectedCategories(prev => prev.filter(c => c.categoryId !== catId))

  const toggleCategoryActive = (catId: string) =>
    setSelectedCategories(prev => prev.map(c => c.categoryId === catId ? { ...c, isActive: !c.isActive } : c))

  const toggleState = (state: string) =>
    setSelectedStates(prev => prev.includes(state) ? prev.filter(s => s !== state) : [...prev, state])

  const handleSave = async () => {
    setSaving(true)
    try {
      await vendorsApi.updateMapping(id!, {
        categories: selectedCategories.map(c => ({ categoryId: c.categoryId, isActive: c.isActive })),
        serviceableLocations: {
          allIndia,
          states: allIndia ? [] : selectedStates,
          cities: allIndia ? [] : cities.split(',').map(s => s.trim()).filter(Boolean),
          pincodes: allIndia ? [] : pincodes.split(',').map(s => s.trim()).filter(Boolean),
        },
        leadTimeDays,
        minimumOrderValue: minOrderValue,
        pricingTier,
        capacity: { maxOrdersPerDay, maxOrderValuePerDay: maxValuePerDay },
        isActive,
      })
      notify.success('Vendor mapping updated successfully')
    } catch (e: any) {
      notify.error(e.response?.data?.error || 'Failed to save mapping')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return (
    <div className="flex justify-center py-20">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
    </div>
  )

  return (
    <div className="space-y-6 max-w-4xl">
      {NotificationBanner}

      <button onClick={() => navigate('/vendors')} className="flex items-center text-gray-600 hover:text-gray-900 text-sm">
        <ArrowLeft className="w-4 h-4 mr-1" /> Back to Vendors
      </button>

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Vendor Mapping</h1>
          <p className="text-gray-500 text-sm">{vendor?.companyName} — {vendor?.vendorCode}</p>
        </div>
        <div className="flex items-center gap-3">
          <div onClick={() => setIsActive(p => !p)} className="flex items-center gap-2 cursor-pointer select-none">
            <div className={`relative w-10 h-5 rounded-full transition-colors ${isActive ? 'bg-emerald-500' : 'bg-gray-300'}`}>
              <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${isActive ? 'translate-x-5' : 'translate-x-0.5'}`} />
            </div>
            <span className="text-sm font-medium text-gray-700">{isActive ? 'Active' : 'Inactive'}</span>
          </div>
          <button onClick={handleSave} disabled={saving} className="btn-primary flex items-center gap-2 disabled:opacity-50">
            <Save className="w-4 h-4" />
            {saving ? 'Saving…' : 'Save Mapping'}
          </button>
        </div>
      </div>

      {/* ── Categories ── */}
      <div className="card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Package className="w-4 h-4 text-gray-400" />
            <h2 className="font-semibold text-gray-900">Categories</h2>
            <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">{selectedCategories.length} selected</span>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={handleSelectAll} className="text-xs text-primary-600 hover:text-primary-800 font-medium">
              Select All
            </button>
            {selectedCategories.length > 0 && (
              <>
                <span className="text-gray-300">|</span>
                <button onClick={handleClearAll} className="text-xs text-red-500 hover:text-red-700 font-medium">
                  Clear All
                </button>
              </>
            )}
          </div>
        </div>
        <p className="text-xs text-gray-500">Only orders containing products from these categories will route to this vendor.</p>

        {/* Search */}
        <div className="relative">
          <input
            value={catSearch}
            onChange={e => handleCatSearchChange(e.target.value)}
            onFocus={() => catSearch && setShowDropdown(true)}
            onBlur={() => setTimeout(() => setShowDropdown(false), 150)}
            placeholder="Search categories to add…"
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500"
          />
          {searching && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
          )}
          {showDropdown && (
            <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-xl shadow-lg max-h-52 overflow-y-auto">
              {searchResults.length === 0 && !searching && (
                <p className="px-4 py-3 text-sm text-gray-400">No results found</p>
              )}
              {searchResults.map(cat => (
                <button
                  key={cat._id}
                  onMouseDown={() => addCategory(cat)}
                  className="w-full text-left px-4 py-2.5 hover:bg-primary-50 text-sm border-b border-gray-50 last:border-0 flex items-center gap-2"
                >
                  <Plus className="w-3.5 h-3.5 text-primary-500 flex-shrink-0" />
                  {getCatLabel(cat)}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Selected chips */}
        {selectedCategories.length === 0 ? (
          <p className="text-sm text-gray-400 italic">No categories added yet — search above or click Select All.</p>
        ) : (
          <div className="flex flex-wrap gap-2 max-h-64 overflow-y-auto">
            {selectedCategories.map(c => (
              <div
                key={c.categoryId}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-sm font-medium transition-colors ${
                  c.isActive
                    ? 'bg-primary-50 border-primary-200 text-primary-700'
                    : 'bg-gray-100 border-gray-200 text-gray-400'
                }`}
              >
                <button
                  onClick={() => toggleCategoryActive(c.categoryId)}
                  title={c.isActive ? 'Click to deactivate' : 'Click to activate'}
                  className="text-xs leading-none"
                >
                  {c.isActive ? '●' : '○'}
                </button>
                <span className="max-w-xs truncate">{c.categoryName}</span>
                <button onClick={() => removeCategory(c.categoryId)} className="hover:text-red-500 transition-colors flex-shrink-0">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Serviceable Locations ── */}
      <div className="card p-6 space-y-4">
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-gray-400" />
          <h2 className="font-semibold text-gray-900">Serviceable Locations</h2>
        </div>

        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={allIndia}
            onChange={e => setAllIndia(e.target.checked)}
            className="w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
          />
          <span className="text-sm font-medium text-gray-700">All India — vendor can service any location</span>
        </label>

        {!allIndia && (
          <div className="space-y-4 pt-2">
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">States</p>
              <div className="flex flex-wrap gap-2">
                {INDIAN_STATES.map(state => (
                  <button
                    key={state}
                    onClick={() => toggleState(state)}
                    className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                      selectedStates.includes(state)
                        ? 'bg-primary-600 text-white border-primary-600'
                        : 'bg-white text-gray-600 border-gray-200 hover:border-primary-300'
                    }`}
                  >
                    {state}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                Cities <span className="font-normal text-gray-400 normal-case">(comma-separated)</span>
              </label>
              <input
                value={cities}
                onChange={e => setCities(e.target.value)}
                placeholder="Mumbai, Delhi, Bangalore…"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                Pincodes <span className="font-normal text-gray-400 normal-case">(comma-separated)</span>
              </label>
              <input
                value={pincodes}
                onChange={e => setPincodes(e.target.value)}
                placeholder="400001, 110001, 560001…"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500"
              />
            </div>
          </div>
        )}
      </div>

      {/* ── Routing Settings ── */}
      <div className="card p-6">
        <div className="flex items-center gap-2 mb-4">
          <Zap className="w-4 h-4 text-gray-400" />
          <h2 className="font-semibold text-gray-900">Routing Settings</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Lead Time (days)</label>
            <input
              type="number" min={1}
              value={leadTimeDays}
              onChange={e => setLeadTimeDays(Number(e.target.value))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Min. Order Value (₹)</label>
            <input
              type="number" min={0}
              value={minOrderValue}
              onChange={e => setMinOrderValue(Number(e.target.value))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Pricing Tier</label>
            <select
              value={pricingTier}
              onChange={e => setPricingTier(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 capitalize"
            >
              {PRICING_TIERS.map(t => <option key={t} value={t} className="capitalize">{t}</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* ── Daily Capacity ── */}
      <div className="card p-6">
        <div className="flex items-center gap-2 mb-4">
          <Settings className="w-4 h-4 text-gray-400" />
          <h2 className="font-semibold text-gray-900">Daily Capacity</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Max Orders / Day</label>
            <input
              type="number" min={1}
              value={maxOrdersPerDay}
              onChange={e => setMaxOrdersPerDay(Number(e.target.value))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Max Order Value / Day (₹)</label>
            <input
              type="number" min={0}
              value={maxValuePerDay}
              onChange={e => setMaxValuePerDay(Number(e.target.value))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500"
            />
          </div>
        </div>
        {mapping?.capacity && (
          <div className="mt-4 pt-4 border-t border-gray-100">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Today's Usage</p>
            <div className="flex gap-6 text-sm text-gray-600">
              <span>Orders today: <strong>{mapping.capacity.currentOrdersToday}</strong> / {maxOrdersPerDay}</span>
              <span>Value today: <strong>₹{(mapping.capacity.currentValueToday || 0).toLocaleString('en-IN')}</strong> / ₹{maxValuePerDay.toLocaleString('en-IN')}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
