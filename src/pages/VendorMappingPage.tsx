import { useEffect, useState, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Plus, X, Save, MapPin, Package, Zap, Settings, Clock, CheckCircle } from 'lucide-react'
import { vendorsApi, categoriesApi, api } from '@/services/api'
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

  // TAT state
  const [tatRecords, setTatRecords] = useState<any[]>([])
  const [tatRequests, setTatRequests] = useState<any[]>([])
  const [tatLoading, setTatLoading] = useState(false)
  const [showTatModal, setShowTatModal] = useState(false)
  const [tatForm, setTatForm] = useState({ destinationCity: '', tatDays: '', vendorSpecific: true })
  const [tatSaving, setTatSaving] = useState(false)
  const [editTatId, setEditTatId] = useState<string | null>(null)
  const [editTatDays, setEditTatDays] = useState('')
  const [deactivateId, setDeactivateId] = useState<string | null>(null)
  const [rejectModal, setRejectModal] = useState<{ id: string } | null>(null)
  const [rejectNote, setRejectNote] = useState('')
  const [reviewingId, setReviewingId] = useState<string | null>(null)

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
      loadTAT()
    }
  }

  const loadTAT = async () => {
    if (!id) return
    setTatLoading(true)
    try {
      const [tatRes, reqRes] = await Promise.all([
        api.get(`/tat/admin?vendorId=${id}`),
        api.get(`/tat/admin/requests?vendorId=${id}`)
      ])
      setTatRecords(tatRes.data.data || [])
      setTatRequests(reqRes.data.data || [])
    } catch {
      // silently ignore
    } finally {
      setTatLoading(false)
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

  const handleTatAdd = async () => {
    if (!tatForm.destinationCity.trim() || !tatForm.tatDays) return
    setTatSaving(true)
    try {
      await api.post('/tat/admin', {
        vendorId: tatForm.vendorSpecific ? id : null,
        originCity: vendor?.warehouseAddress?.city || '',
        destinationCity: tatForm.destinationCity.trim(),
        tatDays: Number(tatForm.tatDays)
      })
      setShowTatModal(false)
      setTatForm({ destinationCity: '', tatDays: '', vendorSpecific: true })
      notify.success('TAT added successfully')
      loadTAT()
    } catch (e: any) {
      notify.error(e.response?.data?.error || 'Failed to add TAT')
    } finally {
      setTatSaving(false)
    }
  }

  const handleTatEdit = async (tatId: string) => {
    if (!editTatDays) return
    try {
      await api.put(`/tat/admin/${tatId}`, { tatDays: Number(editTatDays) })
      setEditTatId(null)
      setEditTatDays('')
      notify.success('TAT updated')
      loadTAT()
    } catch (e: any) {
      notify.error(e.response?.data?.error || 'Failed to update TAT')
    }
  }

  const handleTatDeactivate = async (tatId: string) => {
    try {
      await api.delete(`/tat/admin/${tatId}`)
      setDeactivateId(null)
      notify.success('TAT deactivated')
      loadTAT()
    } catch (e: any) {
      notify.error(e.response?.data?.error || 'Failed to deactivate TAT')
    }
  }

  const handleTatApprove = async (reqId: string) => {
    setReviewingId(reqId)
    try {
      await api.put(`/tat/admin/requests/${reqId}/review`, { action: 'approve' })
      notify.success('Request approved')
      loadTAT()
    } catch (e: any) {
      notify.error(e.response?.data?.error || 'Failed to approve')
    } finally {
      setReviewingId(null)
    }
  }

  const handleTatReject = async () => {
    if (!rejectModal) return
    setReviewingId(rejectModal.id)
    try {
      await api.put(`/tat/admin/requests/${rejectModal.id}/review`, { action: 'reject', reviewNote: rejectNote })
      setRejectModal(null)
      setRejectNote('')
      notify.success('Request rejected')
      loadTAT()
    } catch (e: any) {
      notify.error(e.response?.data?.error || 'Failed to reject')
    } finally {
      setReviewingId(null)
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

      {/* ── City-wise TAT ── */}
      <div className="card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-gray-400" />
              <h2 className="font-semibold text-gray-900">City-wise TAT</h2>
            </div>
            <p className="text-xs text-gray-500 mt-0.5 ml-6">Set guaranteed delivery days from this vendor's warehouse to each destination city</p>
          </div>
          <button onClick={() => setShowTatModal(true)} className="btn-primary flex items-center gap-1.5 text-sm">
            <Plus className="w-4 h-4" /> Add TAT
          </button>
        </div>

        {tatLoading ? (
          <div className="flex justify-center py-6"><div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary-600" /></div>
        ) : tatRecords.length === 0 ? (
          <p className="text-sm text-gray-400 italic">No TAT configured for this vendor yet.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                {['Destination City', 'TAT Days', 'Type', 'Actions'].map(h => (
                  <th key={h} className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide pb-2 pr-4">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tatRecords.map(r => (
                <tr key={r._id} className="border-b border-gray-50 last:border-0">
                  <td className="py-2.5 pr-4 font-medium text-gray-800">{r.destinationCity}</td>
                  <td className="py-2.5 pr-4">
                    {editTatId === r._id ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="number" min={1}
                          value={editTatDays}
                          onChange={e => setEditTatDays(e.target.value)}
                          className="w-20 border border-gray-200 rounded px-2 py-1 text-sm focus:ring-2 focus:ring-primary-500"
                        />
                        <button onClick={() => handleTatEdit(r._id)} className="text-xs text-emerald-600 font-medium hover:text-emerald-800">Save</button>
                        <button onClick={() => { setEditTatId(null); setEditTatDays('') }} className="text-xs text-gray-400 hover:text-gray-600">Cancel</button>
                      </div>
                    ) : (
                      <span>{r.tatDays} day{r.tatDays !== 1 ? 's' : ''}</span>
                    )}
                  </td>
                  <td className="py-2.5 pr-4">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                      r.vendorId ? 'bg-blue-50 text-blue-700' : 'bg-gray-100 text-gray-600'
                    }`}>
                      {r.vendorId ? 'Vendor-specific' : 'Platform default'}
                    </span>
                  </td>
                  <td className="py-2.5">
                    {deactivateId === r._id ? (
                      <div className="flex items-center gap-2 text-xs">
                        <span className="text-gray-600">Confirm?</span>
                        <button onClick={() => handleTatDeactivate(r._id)} className="text-red-600 font-medium hover:text-red-800">Yes</button>
                        <button onClick={() => setDeactivateId(null)} className="text-gray-400 hover:text-gray-600">No</button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => { setEditTatId(r._id); setEditTatDays(String(r.tatDays)) }}
                          className="text-xs text-primary-600 hover:text-primary-800 font-medium"
                        >Edit</button>
                        <button
                          onClick={() => setDeactivateId(r._id)}
                          className="text-xs text-red-500 hover:text-red-700 font-medium"
                        >Deactivate</button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* ── Vendor TAT Requests ── */}
      <div className="card p-6 space-y-4">
        <div>
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-gray-400" />
            <h2 className="font-semibold text-gray-900">Vendor TAT requests</h2>
          </div>
          <p className="text-xs text-gray-500 mt-0.5 ml-6">Review TAT requests submitted by this vendor</p>
        </div>

        {tatLoading ? (
          <div className="flex justify-center py-6"><div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary-600" /></div>
        ) : tatRequests.length === 0 ? (
          <p className="text-sm text-gray-400 italic">No TAT requests from this vendor.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                {['Destination City', 'Origin City', 'Requested Days', 'Submitted On', 'Status', 'Actions'].map(h => (
                  <th key={h} className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide pb-2 pr-4">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tatRequests.map(r => (
                <tr key={r._id} className="border-b border-gray-50 last:border-0">
                  <td className="py-2.5 pr-4 font-medium text-gray-800">{r.destinationCity}</td>
                  <td className="py-2.5 pr-4 text-gray-600">{r.originCity}</td>
                  <td className="py-2.5 pr-4">{r.requestedTatDays} day{r.requestedTatDays !== 1 ? 's' : ''}</td>
                  <td className="py-2.5 pr-4 text-gray-500">{new Date(r.createdAt).toLocaleDateString('en-IN')}</td>
                  <td className="py-2.5 pr-4">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                      r.status === 'pending' ? 'bg-amber-100 text-amber-700' :
                      r.status === 'approved' ? 'bg-emerald-100 text-emerald-700' :
                      'bg-red-100 text-red-600'
                    }`}>
                      {r.status.charAt(0).toUpperCase() + r.status.slice(1)}
                    </span>
                  </td>
                  <td className="py-2.5">
                    {r.status === 'pending' && (
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => handleTatApprove(r._id)}
                          disabled={reviewingId === r._id}
                          className="text-xs text-emerald-600 hover:text-emerald-800 font-medium disabled:opacity-50"
                        >
                          {reviewingId === r._id ? 'Working…' : 'Approve'}
                        </button>
                        <button
                          onClick={() => { setRejectModal({ id: r._id }); setRejectNote('') }}
                          disabled={reviewingId === r._id}
                          className="text-xs text-red-500 hover:text-red-700 font-medium disabled:opacity-50"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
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

      {/* ── Add TAT Modal ── */}
      {showTatModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-md space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-gray-900">Add TAT</h3>
              <button onClick={() => setShowTatModal(false)}><X className="w-4 h-4 text-gray-400" /></button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Destination City *</label>
              <input
                type="text"
                value={tatForm.destinationCity}
                onChange={e => setTatForm(f => ({ ...f, destinationCity: e.target.value }))}
                placeholder="e.g. Mumbai"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">TAT Days *</label>
              <input
                type="number" min={1}
                value={tatForm.tatDays}
                onChange={e => setTatForm(f => ({ ...f, tatDays: e.target.value }))}
                placeholder="e.g. 3"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={tatForm.vendorSpecific}
                onChange={e => setTatForm(f => ({ ...f, vendorSpecific: e.target.checked }))}
                className="w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
              />
              <span className="text-sm text-gray-700">Vendor-specific (uncheck for platform default)</span>
            </label>
            <div className="flex justify-end gap-3 pt-2">
              <button onClick={() => setShowTatModal(false)} className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900">Cancel</button>
              <button
                onClick={handleTatAdd}
                disabled={tatSaving || !tatForm.destinationCity.trim() || !tatForm.tatDays}
                className="btn-primary text-sm disabled:opacity-50"
              >
                {tatSaving ? 'Saving…' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Reject Note Modal ── */}
      {rejectModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-gray-900">Reject Request</h3>
              <button onClick={() => setRejectModal(null)}><X className="w-4 h-4 text-gray-400" /></button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Reason (optional)</label>
              <textarea
                value={rejectNote}
                onChange={e => setRejectNote(e.target.value)}
                rows={3}
                placeholder="Explain why this request is being rejected…"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 resize-none"
              />
            </div>
            <div className="flex justify-end gap-3">
              <button onClick={() => setRejectModal(null)} className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900">Cancel</button>
              <button
                onClick={handleTatReject}
                disabled={reviewingId !== null}
                className="px-4 py-2 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
              >
                {reviewingId ? 'Rejecting…' : 'Reject'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
