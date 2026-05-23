import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { vendorRateCardsApi, vendorsApi, productsApi, customersApi } from '@/services/api'

interface CityPrice { city: string; state: string; price: number | '' }
interface BulkSlab { minQty: number | ''; maxQty: number | '' | null; price: number | '' }

export default function CreateVendorRateCardPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = !!id

  const [vendors, setVendors] = useState<any[]>([])
  const [products, setProducts] = useState<any[]>([])
  const [customers, setCustomers] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  const [form, setForm] = useState({
    vendorId: '',
    customerId: '',
    productId: '',
    basePrice: '' as number | '',
    unit: 'pcs',
    hsnCode: '',
    gstRate: 18 as number | '',
    moq: 1 as number | '',
    leadTimeDays: 7 as number | '',
    validFrom: new Date().toISOString().split('T')[0],
    validTo: '',
    notes: '',
  })

  const [cityPricing, setCityPricing] = useState<CityPrice[]>([])
  const [bulkSlabs, setBulkSlabs] = useState<BulkSlab[]>([])

  useEffect(() => {
    vendorsApi.getAll({ limit: 200, status: 'active' }).then(res => setVendors(res.data?.data || []))
    productsApi.getAll({ limit: 500 }).then(res => setProducts(res.data?.products || []))
    customersApi.getAll({ limit: 200 }).then(res => setCustomers(res.data?.customers || []))
  }, [])

  useEffect(() => {
    if (isEdit) {
      setLoading(true)
      vendorRateCardsApi.getById(id!).then(res => {
        const rc = res.data?.data
        if (rc) {
          setForm({
            vendorId: rc.vendorId?._id || '',
            customerId: rc.customerId?._id || '',
            productId: rc.productId?._id || '',
            basePrice: rc.basePrice,
            unit: rc.unit,
            hsnCode: rc.hsnCode || '',
            gstRate: rc.gstRate,
            moq: rc.moq,
            leadTimeDays: rc.leadTimeDays,
            validFrom: rc.validFrom?.split('T')[0] || '',
            validTo: rc.validTo?.split('T')[0] || '',
            notes: rc.notes || '',
          })
          setCityPricing(rc.cityPricing?.map((cp: any) => ({ city: cp.city, state: cp.state || '', price: cp.price })) || [])
          setBulkSlabs(rc.bulkSlabs?.map((bs: any) => ({ minQty: bs.minQty, maxQty: bs.maxQty, price: bs.price })) || [])
        }
      }).catch(() => toast.error('Failed to load rate card')).finally(() => setLoading(false))
    }
  }, [id])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.vendorId || !form.customerId || !form.productId || !form.basePrice || !form.validTo) {
      toast.error('Please fill all required fields')
      return
    }

    const payload = {
      ...form,
      basePrice: Number(form.basePrice),
      gstRate: Number(form.gstRate),
      moq: Number(form.moq),
      leadTimeDays: Number(form.leadTimeDays),
      cityPricing: cityPricing.filter(cp => cp.city && cp.price).map(cp => ({ city: cp.city, state: cp.state, price: Number(cp.price) })),
      bulkSlabs: bulkSlabs.filter(bs => bs.minQty && bs.price).map(bs => ({ minQty: Number(bs.minQty), maxQty: bs.maxQty ? Number(bs.maxQty) : null, price: Number(bs.price) })),
    }

    try {
      setSaving(true)
      if (isEdit) {
        await vendorRateCardsApi.update(id!, payload)
        toast.success('Rate card updated')
      } else {
        await vendorRateCardsApi.create(payload)
        toast.success('Rate card created')
      }
      navigate('/vendor-rate-cards')
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to save rate card')
    } finally {
      setSaving(false)
    }
  }

  const addCityPrice = () => setCityPricing([...cityPricing, { city: '', state: '', price: '' }])
  const removeCityPrice = (i: number) => setCityPricing(cityPricing.filter((_, idx) => idx !== i))
  const updateCityPrice = (i: number, field: string, value: any) => {
    const updated = [...cityPricing]
    ;(updated[i] as any)[field] = value
    setCityPricing(updated)
  }

  const addBulkSlab = () => setBulkSlabs([...bulkSlabs, { minQty: '', maxQty: '', price: '' }])
  const removeBulkSlab = (i: number) => setBulkSlabs(bulkSlabs.filter((_, idx) => idx !== i))
  const updateBulkSlab = (i: number, field: string, value: any) => {
    const updated = [...bulkSlabs]
    ;(updated[i] as any)[field] = value
    setBulkSlabs(updated)
  }

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button onClick={() => navigate('/vendor-rate-cards')} className="p-2 hover:bg-gray-100 rounded-lg">
          <ArrowLeft className="h-5 w-5 text-gray-600" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{isEdit ? 'Edit' : 'Create'} Rate Card</h1>
          <p className="text-gray-600">Define item-level pricing for a vendor</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Vendor & Product */}
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Vendor, Client & Product</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Vendor *</label>
              <select
                value={form.vendorId}
                onChange={e => setForm({ ...form, vendorId: e.target.value })}
                disabled={isEdit}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 disabled:bg-gray-100"
                required
              >
                <option value="">Select Vendor</option>
                {vendors.map(v => <option key={v._id} value={v._id}>{v.companyName} ({v.vendorCode})</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Client *</label>
              <select
                value={form.customerId}
                onChange={e => setForm({ ...form, customerId: e.target.value })}
                disabled={isEdit}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 disabled:bg-gray-100"
                required
              >
                <option value="">Select Client</option>
                {customers.filter(c => c.customerType === 'main_admin').map(c => <option key={c._id} value={c._id}>{c.companyName} ({c.customerCode})</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Product *</label>
              <select
                value={form.productId}
                onChange={e => setForm({ ...form, productId: e.target.value })}
                disabled={isEdit}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 disabled:bg-gray-100"
                required
              >
                <option value="">Select Product</option>
                {products.map(p => <option key={p._id} value={p._id}>{p.name} ({p.sku})</option>)}
              </select>
            </div>
          </div>
        </div>

        {/* Pricing */}
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Specifications</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Base Price (₹) *</label>
              <input type="number" step="0.01" min="0" value={form.basePrice} onChange={e => setForm({ ...form, basePrice: e.target.value ? Number(e.target.value) : '' })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Unit *</label>
              <select value={form.unit} onChange={e => setForm({ ...form, unit: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500">
                {['pcs', 'kg', 'g', 'ltr', 'ml', 'box', 'pack', 'set', 'pair', 'dozen', 'ream', 'roll', 'meter', 'sqft'].map(u => (
                  <option key={u} value={u}>{u}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">HSN Code</label>
              <input type="text" value={form.hsnCode} onChange={e => setForm({ ...form, hsnCode: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500" placeholder="e.g. 4820" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">GST Rate (%) *</label>
              <select value={form.gstRate} onChange={e => setForm({ ...form, gstRate: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500">
                {[0, 5, 12, 18, 28].map(r => <option key={r} value={r}>{r}%</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">MOQ</label>
              <input type="number" min="1" value={form.moq} onChange={e => setForm({ ...form, moq: e.target.value ? Number(e.target.value) : '' })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Lead Time (days)</label>
              <input type="number" min="1" value={form.leadTimeDays} onChange={e => setForm({ ...form, leadTimeDays: e.target.value ? Number(e.target.value) : '' })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Valid From *</label>
              <input type="date" value={form.validFrom} onChange={e => setForm({ ...form, validFrom: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Valid To *</label>
              <input type="date" value={form.validTo} onChange={e => setForm({ ...form, validTo: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500" required />
            </div>
          </div>
        </div>

        {/* City-wise Pricing */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">City-wise Pricing <span className="text-sm font-normal text-gray-500">(optional overrides)</span></h2>
            <button type="button" onClick={addCityPrice} className="btn-secondary flex items-center gap-1 text-sm !py-1.5 !px-3">
              <Plus className="h-3.5 w-3.5" /> Add City
            </button>
          </div>
          {cityPricing.length === 0 ? (
            <p className="text-sm text-gray-500">No city-specific pricing. Base price will apply everywhere.</p>
          ) : (
            <div className="space-y-3">
              {cityPricing.map((cp, i) => (
                <div key={i} className="flex gap-3 items-end">
                  <div className="flex-1">
                    <label className="block text-xs text-gray-500 mb-1">City</label>
                    <input type="text" value={cp.city} onChange={e => updateCityPrice(i, 'city', e.target.value)} placeholder="e.g. Mumbai"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm" />
                  </div>
                  <div className="flex-1">
                    <label className="block text-xs text-gray-500 mb-1">State</label>
                    <input type="text" value={cp.state} onChange={e => updateCityPrice(i, 'state', e.target.value)} placeholder="e.g. Maharashtra"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm" />
                  </div>
                  <div className="w-36">
                    <label className="block text-xs text-gray-500 mb-1">Price (₹)</label>
                    <input type="number" step="0.01" min="0" value={cp.price} onChange={e => updateCityPrice(i, 'price', e.target.value ? Number(e.target.value) : '')}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm" />
                  </div>
                  <button type="button" onClick={() => removeCityPrice(i)} className="p-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Bulk Slabs */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Bulk Quantity Slabs <span className="text-sm font-normal text-gray-500">(optional)</span></h2>
            <button type="button" onClick={addBulkSlab} className="btn-secondary flex items-center gap-1 text-sm !py-1.5 !px-3">
              <Plus className="h-3.5 w-3.5" /> Add Slab
            </button>
          </div>
          {bulkSlabs.length === 0 ? (
            <p className="text-sm text-gray-500">No bulk pricing. Base price applies for all quantities.</p>
          ) : (
            <div className="space-y-3">
              {bulkSlabs.map((bs, i) => (
                <div key={i} className="flex gap-3 items-end">
                  <div className="w-32">
                    <label className="block text-xs text-gray-500 mb-1">Min Qty</label>
                    <input type="number" min="1" value={bs.minQty} onChange={e => updateBulkSlab(i, 'minQty', e.target.value ? Number(e.target.value) : '')}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm" />
                  </div>
                  <div className="w-32">
                    <label className="block text-xs text-gray-500 mb-1">Max Qty <span className="text-gray-400">(blank=∞)</span></label>
                    <input type="number" min="1" value={bs.maxQty ?? ''} onChange={e => updateBulkSlab(i, 'maxQty', e.target.value ? Number(e.target.value) : null)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm" />
                  </div>
                  <div className="w-36">
                    <label className="block text-xs text-gray-500 mb-1">Price (₹)</label>
                    <input type="number" step="0.01" min="0" value={bs.price} onChange={e => updateBulkSlab(i, 'price', e.target.value ? Number(e.target.value) : '')}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm" />
                  </div>
                  <button type="button" onClick={() => removeBulkSlab(i)} className="p-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Notes */}
        <div className="card p-6">
          <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
          <textarea value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} rows={2} placeholder="Any additional notes..."
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500" />
        </div>

        {/* Actions */}
        <div className="flex gap-4 justify-end">
          <button type="button" onClick={() => navigate('/vendor-rate-cards')} className="btn-secondary">Cancel</button>
          <button type="submit" disabled={saving} className="btn-primary disabled:opacity-50">
            {saving ? 'Saving...' : isEdit ? 'Update Rate Card' : 'Create Rate Card'}
          </button>
        </div>
      </form>
    </div>
  )
}
