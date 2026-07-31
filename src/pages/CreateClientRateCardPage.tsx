import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Package, ChevronLeft, ChevronRight, TrendingDown, TrendingUp } from 'lucide-react'
import { toast } from 'sonner'
import { clientRateCardsApi, customersApi, productsApi } from '@/services/api'

const inputCls = 'w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 bg-white transition-colors'
const labelCls = 'block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5'

export default function CreateClientRateCardPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = !!id

  const [customers, setCustomers] = useState<any[]>([])
  const [products, setProducts] = useState<any[]>([])
  const [selectedProduct, setSelectedProduct] = useState<any>(null)
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null)
  const [imgIndex, setImgIndex] = useState(0)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  const [form, setForm] = useState({
    customerId: '',
    productId: '',
    basePrice: '' as number | '',
    validFrom: new Date().toISOString().split('T')[0],
    validTo: '',
    notes: '',
  })

  useEffect(() => {
    customersApi.getAll({ limit: 200, customerType: 'main_admin' }).then(res => {
      setCustomers((res.data as any)?.customers || [])
    }).catch(err => console.error('Failed to load customers', err))
    productsApi.getAll({ limit: 500 }).then(r => {
      setProducts((r.data as any)?.products || [])
    }).catch(err => console.error('Failed to load products', err))
  }, [])

  useEffect(() => {
    setSelectedCustomer(customers.find((c: any) => c._id === form.customerId) || null)
  }, [form.customerId, customers])

  useEffect(() => {
    if (!form.productId) { setSelectedProduct(null); setImgIndex(0); return }
    productsApi.getById(form.productId).then(r => {
      const raw = (r.data as any)?.product
      if (!raw) return
      setSelectedProduct({
        ...raw,
        basePrice: raw.pricing?.basePrice ?? raw.basePrice,
        mrp: raw.pricing?.mrp ?? raw.mrp,
        gstRate: raw.pricing?.gstRate ?? raw.gstRate,
        hsnCode: raw.pricing?.hsnCode ?? raw.hsnCode,
        unit: raw.inventory?.unit ?? raw.unit,
        minOrderQty: raw.inventory?.minOrderQty ?? raw.minOrderQty,
        inStock: raw.inventory?.inStock ?? raw.inStock,
        category: raw.categoryId ?? raw.category,
      })
    }).catch(() => {})
    setImgIndex(0)
  }, [form.productId])

  useEffect(() => {
    if (!isEdit) return
    setLoading(true)
    clientRateCardsApi.getById(id!).then(res => {
      const rc = res.data?.data
      if (!rc) return
      setForm({
        customerId: rc.customerId?._id || '',
        productId: rc.productId?._id || '',
        basePrice: rc.basePrice,
        validFrom: rc.validFrom?.split('T')[0] || '',
        validTo: rc.validTo?.split('T')[0] || '',
        notes: rc.notes || '',
      })
      setSelectedCustomer(rc.customerId)
      if (rc.productId?._id) {
        productsApi.getById(rc.productId._id).then(r => {
          const raw = (r.data as any)?.product
          if (!raw) return
          setSelectedProduct({
            ...raw,
            basePrice: raw.pricing?.basePrice ?? raw.basePrice,
            mrp: raw.pricing?.mrp ?? raw.mrp,
            gstRate: raw.pricing?.gstRate ?? raw.gstRate,
            hsnCode: raw.pricing?.hsnCode ?? raw.hsnCode,
            unit: raw.inventory?.unit ?? raw.unit,
            minOrderQty: raw.inventory?.minOrderQty ?? raw.minOrderQty,
            inStock: raw.inventory?.inStock ?? raw.inStock,
            category: raw.categoryId ?? raw.category,
          })
        }).catch(() => {})
      }
    }).catch(() => toast.error('Failed to load rate card')).finally(() => setLoading(false))
  }, [id])

  const f = (field: string, value: any) => setForm(prev => ({ ...prev, [field]: value }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.customerId || !form.productId || form.basePrice === '' || !form.validTo) {
      toast.error('Please fill all required fields')
      return
    }
    if (!selectedProduct) {
      toast.error('Product details are still loading, please wait')
      return
    }
    const p = selectedProduct
    const payload = {
      customerId: form.customerId,
      productId: form.productId,
      basePrice: Number(form.basePrice),
      unit: p?.unit || 'pcs',
      hsnCode: p?.hsnCode || '',
      gstRate: p?.gstRate ?? 18,
      validFrom: form.validFrom,
      validTo: form.validTo,
      notes: form.notes,
    }
    try {
      setSaving(true)
      if (isEdit) {
        await clientRateCardsApi.update(id!, payload)
        toast.success('Rate card updated')
      } else {
        await clientRateCardsApi.create(payload)
        toast.success('Rate card created')
      }
      navigate('/client-rate-cards')
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to save rate card')
    } finally {
      setSaving(false)
    }
  }

  const p = selectedProduct
  const basePrice = form.basePrice !== '' ? Number(form.basePrice) : null
  const gstRate = p?.gstRate ?? 18
  const gstAmt = basePrice != null ? basePrice * (gstRate / 100) : null
  const totalWithGst = basePrice != null && gstAmt != null ? basePrice + gstAmt : null
  const stdPrice = p?.basePrice ?? null
  const priceDiff = basePrice != null && stdPrice != null ? basePrice - stdPrice : null
  const validDays = form.validFrom && form.validTo
    ? Math.ceil((new Date(form.validTo).getTime() - new Date(form.validFrom).getTime()) / 86400000)
    : null
  const images: any[] = p?.images || []

  if (loading) return (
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
          <h1 className="text-xl font-bold text-gray-900">{isEdit ? 'Edit' : 'Create'} Client Rate Card</h1>
          <p className="text-sm text-gray-500 mt-0.5">Set a custom price for a client — overrides the standard catalogue price on the web portal</p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="flex flex-col xl:flex-row gap-5 items-start">

          {/* LEFT: form (63%) */}
          <div className="w-full xl:w-[63%] min-w-0 space-y-4">

            {/* Client & Product */}
            <div className="card p-5">
              <p className={labelCls}>Step 1 — Select Client & Product</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Client <span className="text-red-400">*</span></label>
                  {isEdit ? (
                    <div className="px-3 py-2.5 border border-gray-200 rounded-lg text-sm bg-gray-50 text-gray-600">
                      {selectedCustomer?.companyName} {selectedCustomer?.customerCode ? `(${selectedCustomer.customerCode})` : ''}
                    </div>
                  ) : (
                    <select value={form.customerId} onChange={e => f('customerId', e.target.value)} required className={inputCls}>
                      <option value="">Select client...</option>
                      {customers.map(c => <option key={c._id} value={c._id}>{c.companyName} ({c.customerCode})</option>)}
                    </select>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Product <span className="text-red-400">*</span></label>
                  {isEdit ? (
                    <div className="px-3 py-2.5 border border-gray-200 rounded-lg text-sm bg-gray-50 text-gray-600">
                      {p?.name} {p?.sku ? `(${p.sku})` : ''}
                    </div>
                  ) : (
                    <select value={form.productId} onChange={e => f('productId', e.target.value)} required className={inputCls}>
                      <option value="">Select product...</option>
                      {products.map(pr => <option key={pr._id} value={pr._id}>{pr.name} ({pr.sku})</option>)}
                    </select>
                  )}
                </div>
              </div>
            </div>

            {/* Price */}
            <div className="card p-5">
              <p className={labelCls}>Step 2 — Set Client Price</p>

              {stdPrice != null && (
                <div className="flex items-center justify-between bg-gray-50 border border-gray-200 rounded-lg px-4 py-3 mb-4">
                  <div>
                    <p className="text-xs text-gray-400">Standard / catalogue price</p>
                    <p className="text-lg font-bold text-gray-700 mt-0.5">
                      ₹{stdPrice.toLocaleString()}
                      <span className="text-xs font-normal text-gray-400 ml-1">per {p?.unit}</span>
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-400">GST</p>
                    <p className="text-sm font-semibold text-gray-600">{gstRate}%</p>
                  </div>
                  {p?.hsnCode && (
                    <div className="text-right">
                      <p className="text-xs text-gray-400">HSN</p>
                      <p className="text-sm font-semibold text-gray-600">{p.hsnCode}</p>
                    </div>
                  )}
                </div>
              )}

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Client Price <span className="text-red-400">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-lg font-semibold">₹</span>
                  <input
                    type="number" step="0.01" min="0"
                    value={form.basePrice}
                    onChange={e => f('basePrice', e.target.value ? Number(e.target.value) : '')}
                    placeholder="0.00" required
                    className="w-full pl-9 pr-4 py-3.5 border-2 border-gray-200 rounded-xl text-2xl font-bold focus:outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100 bg-white transition-colors [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  />
                  {p && <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-gray-400">per {p.unit}</span>}
                </div>
                {priceDiff != null && (
                  <div className={`inline-flex items-center gap-1.5 mt-2 px-3 py-1.5 rounded-lg text-xs font-semibold ${priceDiff < 0 ? 'bg-green-50 text-green-700' : 'bg-orange-50 text-orange-600'}`}>
                    {priceDiff < 0
                      ? <><TrendingDown className="h-3.5 w-3.5" />₹{Math.abs(priceDiff).toLocaleString()} below standard price</>
                      : <><TrendingUp className="h-3.5 w-3.5" />₹{priceDiff.toLocaleString()} above standard price</>}
                  </div>
                )}
              </div>

              {basePrice != null && (
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { label: 'Client Price', value: `₹${basePrice.toLocaleString()}` },
                    { label: `GST (${gstRate}%)`, value: `₹${gstAmt!.toLocaleString(undefined, { maximumFractionDigits: 2 })}` },
                    { label: 'Total with GST', value: `₹${totalWithGst!.toLocaleString(undefined, { maximumFractionDigits: 2 })}`, highlight: true },
                  ].map(item => (
                    <div key={item.label} className={`rounded-lg px-3 py-2.5 text-center ${item.highlight ? 'bg-primary-50 border border-primary-100' : 'bg-gray-50 border border-gray-100'}`}>
                      <p className="text-[10px] text-gray-400 uppercase tracking-wide mb-0.5">{item.label}</p>
                      <p className={`text-sm font-bold ${item.highlight ? 'text-primary-700' : 'text-gray-800'}`}>{item.value}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Validity */}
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
              {validDays != null && validDays > 0 && (
                <p className="text-xs text-blue-600 font-semibold mt-2.5">This rate card will be active for {validDays} day{validDays !== 1 ? 's' : ''}</p>
              )}
              {validDays != null && validDays <= 0 && (
                <p className="text-xs text-red-500 font-semibold mt-2.5">End date must be after start date</p>
              )}
            </div>

            {/* Notes */}
            <div className="card p-5">
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Notes <span className="text-gray-400 font-normal text-xs">(optional)</span>
              </label>
              <textarea value={form.notes} onChange={e => f('notes', e.target.value)} rows={3}
                placeholder="e.g. Special pricing agreed for Q2 contract renewal..."
                className={inputCls + ' resize-none'} />
            </div>

            <div className="flex flex-col-reverse sm:flex-row gap-3">
              <button type="button" onClick={() => navigate('/client-rate-cards')} className="btn-secondary flex-1 py-2.5">Cancel</button>
              <button type="submit" disabled={saving} className="btn-primary flex-1 py-2.5 font-semibold disabled:opacity-50">
                {saving ? 'Saving...' : isEdit ? 'Update Rate Card' : 'Create Rate Card'}
              </button>
            </div>
          </div>

          {/* RIGHT: product card (35%) */}
          <div className="w-full xl:w-[35%] flex-shrink-0">
            {p ? (
              <div className="card overflow-hidden sticky top-6">
                {/* Image */}
                <div className="relative flex items-center justify-center"
                  style={{ height: 220, background: 'linear-gradient(135deg, hsl(210,30%,97%) 0%, hsl(267,20%,96%) 100%)' }}>
                  {images.length > 0 ? (
                    <>
                      <img src={images[imgIndex]?.url} alt={p.name} className="max-h-full max-w-full object-contain p-4" />
                      {images.length > 1 && (
                        <>
                          <button type="button" onClick={() => setImgIndex(i => (i - 1 + images.length) % images.length)}
                            className="absolute left-2 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white border border-gray-200 rounded-full p-1 shadow">
                            <ChevronLeft className="w-3.5 h-3.5 text-gray-600" />
                          </button>
                          <button type="button" onClick={() => setImgIndex(i => (i + 1) % images.length)}
                            className="absolute right-2 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white border border-gray-200 rounded-full p-1 shadow">
                            <ChevronRight className="w-3.5 h-3.5 text-gray-600" />
                          </button>
                        </>
                      )}
                    </>
                  ) : <Package className="w-14 h-14 text-gray-200" />}
                  {p.inStock != null && (
                    <span className={`absolute top-2 left-2 text-[10px] font-bold px-2 py-0.5 rounded-full border ${p.inStock ? 'bg-green-50 text-green-700 border-green-200' : 'bg-red-50 text-red-600 border-red-200'}`}>
                      {p.inStock ? 'In Stock' : 'Out of Stock'}
                    </span>
                  )}
                </div>

                {images.length > 1 && (
                  <div className="flex gap-1.5 px-4 py-2 border-b border-gray-100 overflow-x-auto">
                    {images.map((img: any, i: number) => (
                      <button type="button" key={i} onClick={() => setImgIndex(i)}
                        className={`w-10 h-10 flex-shrink-0 rounded-lg border-2 overflow-hidden transition-all ${i === imgIndex ? 'border-primary-500 ring-1 ring-primary-200' : 'border-gray-200 hover:border-gray-400'}`}>
                        <img src={img.url} alt="" className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}

                <div className="p-4 space-y-3">
                  {p.brand && <p className="text-[11px] font-bold text-primary-600 uppercase tracking-widest">{p.brand}</p>}
                  <div>
                    <p className="text-sm font-bold text-gray-900 leading-snug">{p.name}</p>
                    {p.description && <p className="text-xs text-gray-500 mt-1 leading-relaxed">{p.description}</p>}
                  </div>

                  <div className="flex flex-wrap gap-1">
                    {p.category?.level1MainCategory && (
                      <span className="text-[10px] bg-primary-50 text-primary-700 border border-primary-100 px-1.5 py-0.5 rounded-full font-medium">{p.category.level1MainCategory}</span>
                    )}
                    {p.category?.level2SubCategory && (
                      <span className="text-[10px] bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded-full">{p.category.level2SubCategory}</span>
                    )}
                    {p.category?.level3ProductType && (
                      <span className="text-[10px] bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded-full">{p.category.level3ProductType}</span>
                    )}
                  </div>

                  {/* Price block */}
                  {stdPrice != null && (() => {
                    const discountPct = p.mrp && p.mrp > stdPrice ? Math.round((1 - stdPrice / p.mrp) * 100) : 0
                    return (
                      <div className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-3">
                        {discountPct > 0 && <span className="inline-block text-[10px] font-bold bg-red-600 text-white px-2 py-0.5 rounded mb-2">Limited time deal</span>}
                        <div className="flex items-baseline gap-2 flex-wrap">
                          {discountPct > 0 && <span className="text-sm font-bold text-red-600">-{discountPct}%</span>}
                          <span className="text-xl font-extrabold text-gray-900">
                            <span className="text-xs align-super font-semibold">₹</span>{stdPrice.toLocaleString()}
                          </span>
                          <span className="text-xs text-gray-400">per {p.unit}</span>
                        </div>
                        {discountPct > 0 && <p className="text-xs text-gray-400 mt-0.5">M.R.P: <span className="line-through">₹{Number(p.mrp).toLocaleString()}</span></p>}
                        <p className="text-[10px] text-gray-400 mt-1">Inclusive of all taxes · {gstRate}% GST</p>
                      </div>
                    )
                  })()}

                  {/* Details */}
                  <div className="border-t border-gray-100 pt-3">
                    <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide mb-2">Product Details</p>
                    <div className="space-y-2">
                      {([
                        ['SKU', p.sku],
                        ['Brand', p.brand],
                        ['Unit', p.unit],
                        ['HSN Code', p.hsnCode],
                        ['GST Rate', p.gstRate != null ? `${p.gstRate}%` : null],
                        ['Min. Order Qty', p.minOrderQty ? `${p.minOrderQty} ${p.unit}` : null],
                        ['MRP', p.mrp != null ? `₹${Number(p.mrp).toLocaleString()}` : null],
                        ['Stock', p.inStock != null ? (p.inStock ? 'In Stock' : 'Out of Stock') : null],
                      ] as [string, string | null][]).filter(([, v]) => v).map(([label, value]) => (
                        <div key={label} className="flex justify-between items-start gap-3">
                          <span className="text-xs text-gray-400 flex-shrink-0 w-24">{label}</span>
                          <span className={`text-xs font-semibold text-right ${label === 'Stock' ? (p.inStock ? 'text-green-600' : 'text-red-500') : 'text-gray-800'}`}>{value}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {p.specifications?.length > 0 && (
                    <div className="border-t border-gray-100 pt-3">
                      <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide mb-2">Specifications</p>
                      <div className="space-y-2">
                        {p.specifications.map((spec: any, i: number) => (
                          <div key={i} className="flex justify-between items-start gap-3">
                            <span className="text-xs text-gray-400 flex-shrink-0 w-24">{spec.name}</span>
                            <span className="text-xs font-semibold text-gray-800 text-right">{spec.value}{spec.unit ? ` ${spec.unit}` : ''}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="card p-8 flex flex-col items-center justify-center text-center">
                <Package className="h-12 w-12 text-gray-200 mb-3" />
                <p className="text-sm font-medium text-gray-400">Product preview</p>
                <p className="text-xs text-gray-300 mt-1">Select a product to see its details here</p>
              </div>
            )}
          </div>

        </div>
      </form>
    </div>
  )
}
