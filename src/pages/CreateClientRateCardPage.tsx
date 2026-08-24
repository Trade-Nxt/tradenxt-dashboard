import React, { useEffect, useState, useMemo, useRef } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, CheckCircle, AlertTriangle, ChevronDown, X } from 'lucide-react'
import { toast } from 'sonner'
import { clientRateCardsApi, customersApi, productsApi, categoriesApi } from '@/services/api'

const inputCls = 'w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 bg-white transition-colors'
const labelCls = 'block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5'

export default function CreateClientRateCardPage() {
  const navigate = useNavigate()
  const { id } = useParams()
  const isEdit = !!id

  // ── Edit-mode state ──────────────────────────────────────────────
  const [editCard, setEditCard]       = useState<any>(null)
  const [loadingEdit, setLoadingEdit] = useState(false)
  const [editPrice, setEditPrice]     = useState('')
  const [editActive, setEditActive]   = useState(true)

  const [customers, setCustomers]         = useState<any[]>([])
  const [categories, setCategories]       = useState<any[]>([])
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([])
  const [catDropdownOpen, setCatDropdownOpen] = useState(false)
  const [catSearch, setCatSearch]         = useState('')
  const catDropdownRef                    = useRef<HTMLDivElement>(null)

  // productsByCategory: categoryId -> product[]
  const [productsByCategory, setProductsByCategory] = useState<Record<string, any[]>>({})
  const [existingCards, setExistingCards] = useState<any[]>([])
  const [prices, setPrices]               = useState<Record<string, string>>({})
  const [loadingProducts, setLoadingProducts] = useState(false)
  const [saving, setSaving]               = useState(false)
  const [result, setResult]               = useState<{ created: any[]; skipped: any[] } | null>(null)

  const [form, setForm] = useState({
    customerId: '',
    validFrom:  new Date().toISOString().split('T')[0],
    validTo:    '',
    notes:      '',
  })

  // Close category dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (catDropdownRef.current && !catDropdownRef.current.contains(e.target as Node))
        setCatDropdownOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  // ── Fetch existing card when in edit mode ───────────────────────
  useEffect(() => {
    if (!isEdit) return
    setLoadingEdit(true)
    clientRateCardsApi.getById(id!)
      .then(res => {
        const rc = res.data?.data
        if (!rc) return
        setEditCard(rc)
        setEditPrice(String(rc.basePrice))
        setEditActive(rc.isActive)
        setForm({
          customerId: rc.customerId?._id || rc.customerId || '',
          validFrom:  rc.validFrom?.split('T')[0] || '',
          validTo:    rc.validTo?.split('T')[0] || '',
          notes:      rc.notes || '',
        })
      })
      .catch(() => toast.error('Failed to load rate card'))
      .finally(() => setLoadingEdit(false))
  }, [id])

  // ── Load customers + categories once ────────────────────────────
  useEffect(() => {
    customersApi.getAll({ limit: 500 }).then(res => {
      setCustomers((res.data as any)?.customers || [])
    }).catch(() => {})
    categoriesApi.getAll({ limit: 1000 }).then(res => {
      setCategories((res.data as any)?.data?.categories || [])
    }).catch(() => {})
  }, [])

  // When customer changes, fetch their existing active rate cards for pre-fill
  useEffect(() => {
    if (!form.customerId) { setExistingCards([]); return }
    clientRateCardsApi.getAll({ customerId: form.customerId, isActive: 'true', limit: 1000 })
      .then(res => setExistingCards((res.data as any)?.data || []))
      .catch(() => setExistingCards([]))
  }, [form.customerId])

  // When selected categories change, fetch products for all in parallel
  useEffect(() => {
    if (selectedCategoryIds.length === 0) { setProductsByCategory({}); setPrices({}); return }
    setLoadingProducts(true)
    Promise.all(
      selectedCategoryIds.map(catId =>
        productsApi.getAll({ categoryId: catId, limit: 500 })
          .then(res => ({ catId, prods: (res.data as any)?.products || [] }))
          .catch(() => ({ catId, prods: [] }))
      )
    ).then(results => {
      const byCategory: Record<string, any[]> = {}
      results.forEach(({ catId, prods }) => { byCategory[catId] = prods })
      setProductsByCategory(byCategory)
    }).finally(() => setLoadingProducts(false))
  }, [selectedCategoryIds])

  // Re-apply pre-fills when existingCards or productsByCategory changes
  useEffect(() => {
    if (!existingCards.length) return
    setPrices(prev => {
      const updated = { ...prev }
      Object.values(productsByCategory).flat().forEach((p: any) => {
        const card = existingCards.find((c: any) =>
          (c.productId?._id || c.productId)?.toString() === p._id?.toString()
        )
        if (card && !updated[p._id]) updated[p._id] = String(card.basePrice)
      })
      return updated
    })
  }, [existingCards, productsByCategory])

  // All products flat (deduplicated by _id — each product has one categoryId so no ambiguity)
  const allProducts = useMemo(() => {
    const seen = new Set<string>()
    return Object.values(productsByCategory).flat().filter((p: any) => {
      if (seen.has(p._id)) return false
      seen.add(p._id)
      return true
    })
  }, [productsByCategory])

  const filledCount = useMemo(
    () => Object.values(prices).filter(v => v !== '' && !isNaN(Number(v)) && Number(v) > 0).length,
    [prices]
  )

  const existingCardMap = useMemo(() => {
    const m: Record<string, any> = {}
    existingCards.forEach((c: any) => {
      const pid = (c.productId?._id || c.productId)?.toString()
      if (pid) m[pid] = c
    })
    return m
  }, [existingCards])

  const toggleCategory = (catId: string) => {
    setSelectedCategoryIds(prev => {
      const next = prev.includes(catId) ? prev.filter(id => id !== catId) : [...prev, catId]
      // if removing, drop prices for that category's products
      if (prev.includes(catId)) {
        const removedProductIds = new Set((productsByCategory[catId] || []).map((p: any) => p._id))
        setPrices(p => {
          const updated = { ...p }
          removedProductIds.forEach(pid => delete updated[pid])
          return updated
        })
      }
      return next
    })
    setResult(null)
  }

  const filteredCategories = useMemo(() =>
    catSearch
      ? categories.filter((c: any) =>
          `${c.level1MainCategory} ${c.level2SubCategory} ${c.level3ProductType}`
            .toLowerCase().includes(catSearch.toLowerCase())
        )
      : categories
  , [categories, catSearch])

  const categoryLabel = (c: any) => `${c.level1MainCategory} › ${c.level2SubCategory} › ${c.level3ProductType}`

  const f = (field: string, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }))
    if (field === 'customerId') { setExistingCards([]); setPrices({}) }
    setResult(null)
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.validTo) { toast.error('Valid To is required'); return }
    const price = Number(editPrice)
    if (!editPrice || isNaN(price) || price <= 0) { toast.error('Enter a valid price'); return }
    try {
      setSaving(true)
      await clientRateCardsApi.update(id!, {
        basePrice: price,
        validFrom: form.validFrom,
        validTo:   form.validTo,
        isActive:  editActive,
        notes:     form.notes,
      })
      toast.success('Rate card updated')
      navigate('/client-rate-cards')
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to update rate card')
    } finally {
      setSaving(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.customerId || selectedCategoryIds.length === 0 || !form.validTo) {
      toast.error('Please fill Client, at least one Category, and Valid To')
      return
    }
    if (filledCount === 0) {
      toast.error('Enter at least one negotiated price')
      return
    }

    const items = allProducts
      .filter((p: any) => prices[p._id] !== '' && !isNaN(Number(prices[p._id])) && Number(prices[p._id]) > 0)
      .map((p: any) => ({ productId: p._id, basePrice: Number(prices[p._id]) }))

    try {
      setSaving(true)
      const res = await clientRateCardsApi.bulkCreate({
        customerId: form.customerId,
        validFrom:  form.validFrom,
        validTo:    form.validTo,
        notes:      form.notes,
        items,
      })
      const data = res.data
      setResult({ created: data.created || [], skipped: data.skipped || [] })
      if ((data.created || []).length > 0)
        toast.success(`${data.created.length} rate card${data.created.length !== 1 ? 's' : ''} saved`)
      if ((data.skipped || []).length > 0)
        toast.warning(`${data.skipped.length} product${data.skipped.length !== 1 ? 's' : ''} skipped — see summary below`)
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to save rate cards')
    } finally {
      setSaving(false)
    }
  }

  // ── Edit mode render ─────────────────────────────────────────────
  if (isEdit) {
    const rc = editCard
    const product = rc?.productId
    const customer = rc?.customerId
    const stdPrice = product?.pricing?.basePrice
    const gstRate  = rc?.gstRate ?? 18
    const price    = Number(editPrice)
    const gstAmt   = !isNaN(price) && price > 0 ? price * (gstRate / 100) : null
    const validDays = form.validFrom && form.validTo
      ? Math.ceil((new Date(form.validTo).getTime() - new Date(form.validFrom).getTime()) / 86400000)
      : null

    if (loadingEdit) return (
      <div className="flex justify-center items-center py-24">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
      </div>
    )

    return (
      <div className="w-full">
        <div className="flex items-center gap-3 mb-6">
          <button onClick={() => navigate('/client-rate-cards')}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors flex-shrink-0">
            <ArrowLeft className="h-5 w-5 text-gray-500" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-gray-900">Edit Client Rate Card</h1>
            <p className="text-sm text-gray-500 mt-0.5">Update price, validity, or status — client and product cannot be changed</p>
          </div>
        </div>

        <form onSubmit={handleEditSubmit}>
          <div className="max-w-2xl space-y-4">

            {/* Locked: Client & Product */}
            <div className="card p-5">
              <p className={labelCls}>Client &amp; Product (read-only)</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Client</label>
                  <div className="px-3 py-2.5 border border-gray-200 rounded-lg text-sm bg-gray-50 text-gray-600">
                    {customer?.companyName}
                    {customer?.customerCode ? ` (${customer.customerCode})` : ''}
                    {customer?.customerType === 'branch' && customer?.branchName ? ` — ${customer.branchName}` : ''}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Product</label>
                  <div className="px-3 py-2.5 border border-gray-200 rounded-lg text-sm bg-gray-50 text-gray-600">
                    {product?.name}{product?.sku ? ` (${product.sku})` : ''}
                  </div>
                </div>
              </div>
            </div>

            {/* Editable: Price */}
            <div className="card p-5">
              <p className={labelCls}>Negotiated Price</p>
              {stdPrice != null && (
                <div className="flex items-center justify-between bg-gray-50 border border-gray-200 rounded-lg px-4 py-3 mb-4">
                  <div>
                    <p className="text-xs text-gray-400">Standard / catalogue price</p>
                    <p className="text-lg font-bold text-gray-700">₹{stdPrice.toLocaleString()}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-400">GST</p>
                    <p className="text-sm font-semibold text-gray-600">{gstRate}%</p>
                  </div>
                  {rc?.hsnCode && (
                    <div className="text-right">
                      <p className="text-xs text-gray-400">HSN</p>
                      <p className="text-sm font-semibold text-gray-600">{rc.hsnCode}</p>
                    </div>
                  )}
                </div>
              )}
              <div className="relative mb-3">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-lg font-semibold">₹</span>
                <input
                  type="number" step="0.01" min="0" required
                  value={editPrice}
                  onChange={e => setEditPrice(e.target.value)}
                  placeholder="0.00"
                  className="w-full pl-9 pr-4 py-3.5 border-2 border-gray-200 rounded-xl text-2xl font-bold focus:outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100 bg-white [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                />
              </div>
              {gstAmt != null && (
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { label: 'Base Price', value: `₹${price.toLocaleString()}` },
                    { label: `GST (${gstRate}%)`, value: `₹${gstAmt.toLocaleString(undefined, { maximumFractionDigits: 2 })}` },
                    { label: 'Total with GST', value: `₹${(price + gstAmt).toLocaleString(undefined, { maximumFractionDigits: 2 })}`, highlight: true },
                  ].map(item => (
                    <div key={item.label} className={`rounded-lg px-3 py-2.5 text-center ${
                      item.highlight ? 'bg-primary-50 border border-primary-100' : 'bg-gray-50 border border-gray-100'
                    }`}>
                      <p className="text-[10px] text-gray-400 uppercase tracking-wide mb-0.5">{item.label}</p>
                      <p className={`text-sm font-bold ${item.highlight ? 'text-primary-700' : 'text-gray-800'}`}>{item.value}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Editable: Validity */}
            <div className="card p-5">
              <p className={labelCls}>Validity Period</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Valid From <span className="text-red-400">*</span></label>
                  <input type="date" value={form.validFrom} onChange={e => f('validFrom', e.target.value)} required className={inputCls} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Valid To <span className="text-red-400">*</span></label>
                  <input type="date" value={form.validTo} onChange={e => f('validTo', e.target.value)} required className={inputCls} />
                </div>
              </div>
              {validDays != null && validDays > 0 && (
                <p className="text-xs text-blue-600 font-semibold mt-2.5">Active for {validDays} day{validDays !== 1 ? 's' : ''}</p>
              )}
              {validDays != null && validDays <= 0 && (
                <p className="text-xs text-red-500 font-semibold mt-2.5">End date must be after start date</p>
              )}
            </div>

            {/* Editable: Status */}
            <div className="card p-5">
              <p className={labelCls}>Status</p>
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editActive}
                  onChange={e => setEditActive(e.target.checked)}
                  className="w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                />
                <span className="text-sm font-medium text-gray-700">Active</span>
                <span className="text-xs text-gray-400">(uncheck to deactivate this rate card)</span>
              </label>
            </div>

            {/* Editable: Notes */}
            <div className="card p-5">
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Notes <span className="text-gray-400 font-normal text-xs">(optional)</span>
              </label>
              <textarea value={form.notes} onChange={e => f('notes', e.target.value)} rows={3}
                placeholder="e.g. Revised pricing for Q3 contract..."
                className={inputCls + ' resize-none'} />
            </div>

            {/* Actions */}
            <div className="flex flex-col-reverse sm:flex-row gap-3">
              <button type="button" onClick={() => navigate('/client-rate-cards')} className="btn-secondary flex-1 py-2.5">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="btn-primary flex-1 py-2.5 font-semibold disabled:opacity-50">
                {saving ? 'Saving...' : 'Update Rate Card'}
              </button>
            </div>

          </div>
        </form>
      </div>
    )
  }

  // ── Create mode render ────────────────────────────────────────────
  return (
    <div className="w-full">
      {/* Page header */}
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate('/client-rate-cards')}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors flex-shrink-0">
          <ArrowLeft className="h-5 w-5 text-gray-500" />
        </button>
        <div>
          <h1 className="text-xl font-bold text-gray-900">Create Client Rate Cards</h1>
          <p className="text-sm text-gray-500 mt-0.5">Set negotiated prices for a client across an entire product category</p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="flex flex-col xl:flex-row gap-5 items-start">

          {/* LEFT: form */}
          <div className="w-full xl:w-[65%] min-w-0 space-y-4">

            {/* STEP 1 — Client & Category */}
            <div className="card p-5">
              <p className={labelCls}>Step 1 — Select Client &amp; Category</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Client */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Client <span className="text-red-400">*</span>
                  </label>
                  <select value={form.customerId} onChange={e => f('customerId', e.target.value)} required className={inputCls}>
                    <option value="">Select client...</option>
                    {customers
                      .filter((c: any) => c.customerType === 'main_admin')
                      .map((main: any) => {
                        const branches = customers.filter((c: any) => c.customerType === 'branch' &&
                          (c.parentCustomerId === main._id || c.parentCustomerId?._id === main._id || c.mainAdminId === main._id || c.mainAdminId?._id === main._id))
                        return branches.length > 0 ? (
                          <optgroup key={main._id} label={`${main.companyName} (${main.customerCode})`}>
                            <option value={main._id}>{main.companyName} — Main</option>
                            {branches.map((b: any) => (
                              <option key={b._id} value={b._id}>
                                &nbsp;&nbsp;↳ {b.branchName || b.companyName} {b.branchCode ? `(${b.branchCode})` : ''}
                              </option>
                            ))}
                          </optgroup>
                        ) : (
                          <option key={main._id} value={main._id}>{main.companyName} ({main.customerCode})</option>
                        )
                      })}
                  </select>
                </div>

                {/* Category multi-select dropdown */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Category <span className="text-red-400">*</span>
                  </label>
                  <div className="relative" ref={catDropdownRef}>
                    <button
                      type="button"
                      onClick={() => setCatDropdownOpen(o => !o)}
                      className={inputCls + ' flex items-center justify-between text-left'}
                    >
                      <span className={selectedCategoryIds.length === 0 ? 'text-gray-400' : 'text-gray-900'}>
                        {selectedCategoryIds.length === 0
                          ? 'Select categories...'
                          : `${selectedCategoryIds.length} selected`}
                      </span>
                      <ChevronDown className="h-4 w-4 text-gray-400 flex-shrink-0" />
                    </button>
                    {catDropdownOpen && (
                      <div className="absolute z-20 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg">
                        <div className="p-2 border-b border-gray-100">
                          <input
                            type="text"
                            placeholder="Search categories..."
                            value={catSearch}
                            onChange={e => setCatSearch(e.target.value)}
                            className="w-full px-2 py-1.5 text-sm border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-primary-500"
                            autoFocus
                          />
                        </div>
                        <div className="max-h-52 overflow-y-auto">
                          {filteredCategories.length === 0 ? (
                            <p className="text-xs text-gray-400 px-3 py-2">No categories found</p>
                          ) : filteredCategories.map((c: any) => (
                            <label key={c._id} className="flex items-center gap-2 px-3 py-2 hover:bg-gray-50 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={selectedCategoryIds.includes(c._id)}
                                onChange={() => toggleCategory(c._id)}
                                className="w-3.5 h-3.5 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                              />
                              <span className="text-xs text-gray-700">{categoryLabel(c)}</span>
                            </label>
                          ))}
                        </div>
                        {selectedCategoryIds.length > 0 && (
                          <div className="p-2 border-t border-gray-100">
                            <button
                              type="button"
                              onClick={() => { setSelectedCategoryIds([]); setResult(null) }}
                              className="text-xs text-red-500 hover:text-red-700 flex items-center gap-1"
                            >
                              <X className="h-3 w-3" /> Clear all
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                  {/* Selected category chips */}
                  {selectedCategoryIds.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {selectedCategoryIds.map(id => {
                        const cat = categories.find((c: any) => c._id === id)
                        return cat ? (
                          <span key={id} className="inline-flex items-center gap-1 px-2 py-0.5 bg-primary-50 text-primary-700 text-xs rounded-full border border-primary-100">
                            {cat.level3ProductType}
                            <button type="button" onClick={() => toggleCategory(id)} className="hover:text-primary-900">
                              <X className="h-3 w-3" />
                            </button>
                          </span>
                        ) : null
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* STEP 2 — Product price table */}
            {form.customerId && selectedCategoryIds.length > 0 && (
              <div className="card p-5">
                <p className={labelCls}>Step 2 — Price Products</p>

                {loadingProducts ? (
                  <div className="flex justify-center py-10">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-600" />
                  </div>
                ) : allProducts.length === 0 ? (
                  <p className="text-sm text-gray-400 py-6 text-center">No products found in selected categories</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-gray-100">
                          <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide pb-2 pr-3">Product</th>
                          <th className="text-right text-xs font-semibold text-gray-500 uppercase tracking-wide pb-2 px-3">MRP</th>
                          <th className="text-right text-xs font-semibold text-gray-500 uppercase tracking-wide pb-2 px-3">GST</th>
                          <th className="text-right text-xs font-semibold text-gray-500 uppercase tracking-wide pb-2 px-3">HSN</th>
                          <th className="text-right text-xs font-semibold text-gray-500 uppercase tracking-wide pb-2 pl-3">Negotiated price</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-50">
                        {selectedCategoryIds.map(catId => {
                          const cat = categories.find((c: any) => c._id === catId)
                          const prods = productsByCategory[catId] || []
                          return (
                            <React.Fragment key={catId}>
                              <tr className="bg-gray-100">
                                <td colSpan={5} className="py-2 px-3 text-xs font-bold text-gray-700">
                                  {cat ? categoryLabel(cat) : catId} — {prods.length} product{prods.length !== 1 ? 's' : ''}
                                </td>
                              </tr>
                              {prods.map((p: any) => {
                                const existing = existingCardMap[p._id?.toString()]
                                const val = prices[p._id] ?? ''
                                return (
                                  <tr key={p._id} className="hover:bg-gray-50/50">
                                    <td className="py-2.5 pr-3">
                                      <div className="font-medium text-gray-900">{p.name}</div>
                                      <div className="text-xs text-gray-400">{p.sku}</div>
                                    </td>
                                    <td className="py-2.5 px-3 text-right text-gray-600 whitespace-nowrap">
                                      {p.pricing?.mrp != null ? `₹${Number(p.pricing.mrp).toLocaleString()}` : '—'}
                                    </td>
                                    <td className="py-2.5 px-3 text-right text-gray-600 whitespace-nowrap">
                                      {p.pricing?.gstRate != null ? `${p.pricing.gstRate}%` : '—'}
                                    </td>
                                    <td className="py-2.5 px-3 text-right text-gray-500 whitespace-nowrap">
                                      {p.pricing?.hsnCode || '—'}
                                    </td>
                                    <td className="py-2.5 pl-3">
                                      <div className="flex flex-col items-end gap-1">
                                        <div className="relative">
                                          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs font-semibold">₹</span>
                                          <input
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            placeholder="—"
                                            value={val}
                                            onChange={e => setPrices(prev => ({ ...prev, [p._id]: e.target.value }))}
                                            className="w-32 pl-6 pr-2 py-1.5 border border-gray-200 rounded-lg text-sm text-right focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 bg-white [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                          />
                                        </div>
                                        {existing && (
                                          <span className="text-[10px] text-amber-600 font-medium">
                                            current: ₹{Number(existing.basePrice).toLocaleString()}
                                          </span>
                                        )}
                                      </div>
                                    </td>
                                  </tr>
                                )
                              })}
                            </React.Fragment>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* STEP 3 — Validity */}
            <div className="card p-5">
              <p className={labelCls}>Step 3 — Validity Period</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Valid From <span className="text-red-400">*</span></label>
                  <input type="date" value={form.validFrom} onChange={e => f('validFrom', e.target.value)} required className={inputCls} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Valid To <span className="text-red-400">*</span></label>
                  <input type="date" value={form.validTo} onChange={e => f('validTo', e.target.value)} required className={inputCls} />
                </div>
              </div>
              {form.validFrom && form.validTo && (() => {
                const days = Math.ceil((new Date(form.validTo).getTime() - new Date(form.validFrom).getTime()) / 86400000)
                if (days > 0) return <p className="text-xs text-blue-600 font-semibold mt-2.5">Active for {days} day{days !== 1 ? 's' : ''}</p>
                if (days <= 0) return <p className="text-xs text-red-500 font-semibold mt-2.5">End date must be after start date</p>
              })()}
            </div>

            {/* Notes */}
            <div className="card p-5">
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Notes <span className="text-gray-400 font-normal text-xs">(optional — applies to all rate cards in this submission)</span>
              </label>
              <textarea value={form.notes} onChange={e => f('notes', e.target.value)} rows={3}
                placeholder="e.g. Special pricing agreed for Q2 contract renewal..."
                className={inputCls + ' resize-none'} />
            </div>

            {/* Actions */}
            <div className="flex flex-col-reverse sm:flex-row gap-3">
              <button type="button" onClick={() => navigate('/client-rate-cards')} className="btn-secondary flex-1 py-2.5">
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || filledCount === 0}
                className="btn-primary flex-1 py-2.5 font-semibold disabled:opacity-50"
              >
                {saving ? 'Saving...' : `Save rate cards (${filledCount} filled)`}
              </button>
            </div>

            {/* Result summary */}
            {result && (
              <div className="card p-5 space-y-3">
                {result.created.length > 0 && (
                  <div className="flex items-start gap-2 text-green-700">
                    <CheckCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                    <p className="text-sm font-medium">{result.created.length} rate card{result.created.length !== 1 ? 's' : ''} created successfully</p>
                  </div>
                )}
                {result.skipped.length > 0 && (
                  <div>
                    <div className="flex items-start gap-2 text-amber-700 mb-2">
                      <AlertTriangle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                      <p className="text-sm font-medium">{result.skipped.length} product{result.skipped.length !== 1 ? 's' : ''} skipped — requires manual attention</p>
                    </div>
                    <ul className="space-y-1 pl-6">
                      {result.skipped.map((s: any, i: number) => (
                        <li key={i} className="text-xs text-gray-600">
                          <span className="font-medium">{s.productName || s.productId}</span>
                          <span className="text-gray-400"> — {s.reason}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {result.created.length > 0 && (
                  <button type="button" onClick={() => navigate('/client-rate-cards')}
                    className="btn-primary text-sm py-2 px-4">
                    View all rate cards
                  </button>
                )}
              </div>
            )}
          </div>

          {/* RIGHT: summary panel */}
          <div className="w-full xl:w-[33%] flex-shrink-0">
            <div className="card p-5 sticky top-6 space-y-4">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Summary</p>

              {selectedCategoryIds.length === 0 ? (
                <p className="text-sm text-gray-400">Select categories to see product counts</p>
              ) : loadingProducts ? (
                <div className="flex justify-center py-4">
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary-600" />
                </div>
              ) : (
                <>
                  <div className="space-y-1">
                    <p className="text-xs text-gray-400">Selected {selectedCategoryIds.length} categor{selectedCategoryIds.length !== 1 ? 'ies' : 'y'}</p>
                    {selectedCategoryIds.map(id => {
                      const cat = categories.find((c: any) => c._id === id)
                      return cat ? (
                        <p key={id} className="text-xs font-medium text-gray-700">{cat.level3ProductType}</p>
                      ) : null
                    })}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-gray-50 rounded-lg px-3 py-2.5 text-center">
                      <p className="text-[10px] text-gray-400 uppercase tracking-wide mb-0.5">Products</p>
                      <p className="text-xl font-bold text-gray-800">{allProducts.length}</p>
                    </div>
                    <div className="bg-primary-50 rounded-lg px-3 py-2.5 text-center">
                      <p className="text-[10px] text-gray-400 uppercase tracking-wide mb-0.5">Priced</p>
                      <p className="text-xl font-bold text-primary-700">{filledCount}</p>
                    </div>
                  </div>

                  {allProducts.length > 0 && (
                    <div>
                      <div className="flex justify-between text-xs text-gray-500 mb-1">
                        <span>{filledCount} priced</span>
                        <span>{allProducts.length - filledCount} remaining</span>
                      </div>
                      <div className="w-full bg-gray-100 rounded-full h-1.5">
                        <div
                          className="bg-primary-500 h-1.5 rounded-full transition-all"
                          style={{ width: `${allProducts.length > 0 ? (filledCount / allProducts.length) * 100 : 0}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {Object.keys(existingCardMap).length > 0 && (
                    <p className="text-xs text-amber-600 font-medium">
                      {Object.keys(existingCardMap).length} product{Object.keys(existingCardMap).length !== 1 ? 's' : ''} already have an active rate card — pre-filled above
                    </p>
                  )}
                </>
              )}
            </div>
          </div>

        </div>
      </form>
    </div>
  )
}
