import { useEffect, useState } from 'react'
import { useNavigate, useParams, useLocation } from 'react-router-dom'
import { ArrowLeft, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { vendorRateContractsApi, vendorsApi, productsApi } from '@/services/api'

interface ContractItem {
  productId: string
  lockedPrice: number | ''
  unit: string
  hsnCode: string
  gstRate: number
  moq: number | ''
  cityPricing: Array<{ city: string; state: string; price: number | '' }>
}

export default function CreateVendorRateContractPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const isRevise = location.pathname.includes('/revise/')
  const isEdit = !!id && !isRevise

  const [vendors, setVendors] = useState<any[]>([])
  const [products, setProducts] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  const [form, setForm] = useState({
    vendorId: '',
    title: '',
    description: '',
    validFrom: new Date().toISOString().split('T')[0],
    validTo: '',
    paymentTerms: 'Net 30',
    deliveryTerms: '',
    defaultLeadTimeDays: 7 as number | '',
    status: 'draft',
    notes: '',
    revisionNotes: '',
  })

  const [items, setItems] = useState<ContractItem[]>([])

  useEffect(() => {
    vendorsApi.getAll({ limit: 200, status: 'active' }).then(res => setVendors(res.data?.data || []))
    productsApi.getAll({ limit: 500 }).then(res => setProducts(res.data?.products || []))
  }, [])

  useEffect(() => {
    if (id) {
      setLoading(true)
      vendorRateContractsApi.getById(id).then(res => {
        const c = res.data?.data
        if (c) {
          setForm({
            vendorId: c.vendorId?._id || '',
            title: isRevise ? c.title : c.title,
            description: c.description || '',
            validFrom: isRevise ? new Date().toISOString().split('T')[0] : (c.validFrom?.split('T')[0] || ''),
            validTo: c.validTo?.split('T')[0] || '',
            paymentTerms: c.paymentTerms || 'Net 30',
            deliveryTerms: c.deliveryTerms || '',
            defaultLeadTimeDays: c.defaultLeadTimeDays || 7,
            status: isRevise ? 'active' : c.status,
            notes: c.notes || '',
            revisionNotes: '',
          })
          setItems(c.items?.map((item: any) => ({
            productId: item.productId?._id || item.productId || '',
            lockedPrice: item.lockedPrice,
            unit: item.unit || 'pcs',
            hsnCode: item.hsnCode || '',
            gstRate: item.gstRate || 18,
            moq: item.moq || 1,
            cityPricing: item.cityPricing?.map((cp: any) => ({ city: cp.city, state: cp.state || '', price: cp.price })) || []
          })) || [])
        }
      }).catch(() => toast.error('Failed to load contract')).finally(() => setLoading(false))
    }
  }, [id])

  const addItem = () => setItems([...items, { productId: '', lockedPrice: '', unit: 'pcs', hsnCode: '', gstRate: 18, moq: 1, cityPricing: [] }])
  const removeItem = (i: number) => setItems(items.filter((_, idx) => idx !== i))
  const updateItem = (i: number, field: string, value: any) => {
    const updated = [...items]; (updated[i] as any)[field] = value; setItems(updated)
  }

  const addCityToItem = (i: number) => {
    const updated = [...items]
    updated[i].cityPricing.push({ city: '', state: '', price: '' })
    setItems(updated)
  }
  const removeCityFromItem = (itemIdx: number, cityIdx: number) => {
    const updated = [...items]
    updated[itemIdx].cityPricing = updated[itemIdx].cityPricing.filter((_, idx) => idx !== cityIdx)
    setItems(updated)
  }
  const updateCityInItem = (itemIdx: number, cityIdx: number, field: string, value: any) => {
    const updated = [...items]
    ;(updated[itemIdx].cityPricing[cityIdx] as any)[field] = value
    setItems(updated)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.vendorId || !form.title || !form.validTo || items.length === 0) {
      toast.error('Vendor, title, validity, and at least one item are required')
      return
    }

    const payload = {
      ...form,
      defaultLeadTimeDays: Number(form.defaultLeadTimeDays) || 7,
      items: items.filter(it => it.productId && it.lockedPrice).map(it => ({
        productId: it.productId,
        lockedPrice: Number(it.lockedPrice),
        unit: it.unit,
        hsnCode: it.hsnCode,
        gstRate: Number(it.gstRate),
        moq: Number(it.moq) || 1,
        cityPricing: it.cityPricing.filter(cp => cp.city && cp.price).map(cp => ({ city: cp.city, state: cp.state, price: Number(cp.price) }))
      }))
    }

    try {
      setSaving(true)
      if (isRevise) {
        await vendorRateContractsApi.revise(id!, { ...payload, revisionNotes: form.revisionNotes })
        toast.success('Contract revised successfully')
      } else if (isEdit) {
        await vendorRateContractsApi.update(id!, payload)
        toast.success('Contract updated')
      } else {
        await vendorRateContractsApi.create(payload)
        toast.success('Contract created')
      }
      navigate('/vendor-rate-contracts')
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to save contract')
    } finally { setSaving(false) }
  }

  if (loading) return <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" /></div>

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <button onClick={() => navigate('/vendor-rate-contracts')} className="p-2 hover:bg-gray-100 rounded-lg">
          <ArrowLeft className="h-5 w-5 text-gray-600" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {isRevise ? 'Revise Contract' : isEdit ? 'Edit Contract' : 'New Rate Contract'}
          </h1>
          <p className="text-gray-600">
            {isRevise ? 'Create a new version with updated pricing' : 'Define long-term negotiated pricing'}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Contract Details */}
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Contract Details</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Vendor *</label>
              <select value={form.vendorId} onChange={e => setForm({ ...form, vendorId: e.target.value })} disabled={isEdit || isRevise}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 disabled:bg-gray-100" required>
                <option value="">Select Vendor</option>
                {vendors.map(v => <option key={v._id} value={v._id}>{v.companyName} ({v.vendorCode})</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Title *</label>
              <input type="text" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="e.g. Q1 2025 Office Supplies"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500" required />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <input type="text" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Brief description..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500" />
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mt-4">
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
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Payment Terms</label>
              <select value={form.paymentTerms} onChange={e => setForm({ ...form, paymentTerms: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500">
                {['Net 15', 'Net 30', 'Net 45', 'Net 60', 'Advance', 'COD'].map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Lead Time (days)</label>
              <input type="number" min="1" value={form.defaultLeadTimeDays} onChange={e => setForm({ ...form, defaultLeadTimeDays: e.target.value ? Number(e.target.value) : '' })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })} disabled={isRevise}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 disabled:bg-gray-100">
                <option value="draft">Draft</option>
                <option value="pending_approval">Pending Approval</option>
                {(isEdit || isRevise) && <option value="active">Active</option>}
              </select>
            </div>
          </div>
        </div>

        {/* Revision Notes (only for revise) */}
        {isRevise && (
          <div className="card p-6">
            <label className="block text-sm font-medium text-gray-700 mb-1">Revision Notes *</label>
            <textarea value={form.revisionNotes} onChange={e => setForm({ ...form, revisionNotes: e.target.value })} rows={2}
              placeholder="What changed in this revision..." className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500" />
          </div>
        )}

        {/* Contract Items */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Contract Items</h2>
            <button type="button" onClick={addItem} className="btn-secondary flex items-center gap-1 text-sm !py-1.5 !px-3">
              <Plus className="h-3.5 w-3.5" /> Add Item
            </button>
          </div>

          {items.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-6">No items added. Click "Add Item" to start.</p>
          ) : (
            <div className="space-y-6">
              {items.map((item, i) => (
                <div key={i} className="border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-medium text-gray-700">Item #{i + 1}</span>
                    <button type="button" onClick={() => removeItem(i)} className="text-red-500 hover:text-red-700 p-1"><Trash2 className="h-4 w-4" /></button>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
                    <div className="md:col-span-2">
                      <label className="block text-xs text-gray-500 mb-1">Product *</label>
                      <select value={item.productId} onChange={e => updateItem(i, 'productId', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm">
                        <option value="">Select Product</option>
                        {products.map(p => <option key={p._id} value={p._id}>{p.name} ({p.sku})</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-gray-500 mb-1">Locked Price (₹) *</label>
                      <input type="number" step="0.01" min="0" value={item.lockedPrice} onChange={e => updateItem(i, 'lockedPrice', e.target.value ? Number(e.target.value) : '')}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-500 mb-1">Unit</label>
                      <select value={item.unit} onChange={e => updateItem(i, 'unit', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm">
                        {['pcs', 'kg', 'g', 'ltr', 'ml', 'box', 'pack', 'set', 'pair', 'dozen', 'ream', 'roll', 'meter', 'sqft'].map(u => <option key={u} value={u}>{u}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-gray-500 mb-1">GST %</label>
                      <select value={item.gstRate} onChange={e => updateItem(i, 'gstRate', Number(e.target.value))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm">
                        {[0, 5, 12, 18, 28].map(r => <option key={r} value={r}>{r}%</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-gray-500 mb-1">MOQ</label>
                      <input type="number" min="1" value={item.moq} onChange={e => updateItem(i, 'moq', e.target.value ? Number(e.target.value) : '')}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm" />
                    </div>
                  </div>

                  {/* City pricing for this item */}
                  <div className="mt-3 pl-4 border-l-2 border-gray-100">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs text-gray-500">City-wise price overrides</span>
                      <button type="button" onClick={() => addCityToItem(i)} className="text-xs text-primary-600 hover:text-primary-800">+ Add City</button>
                    </div>
                    {item.cityPricing.map((cp, ci) => (
                      <div key={ci} className="flex gap-2 items-center mb-2">
                        <input type="text" value={cp.city} onChange={e => updateCityInItem(i, ci, 'city', e.target.value)} placeholder="City"
                          className="flex-1 px-2 py-1.5 border border-gray-300 rounded text-sm focus:ring-1 focus:ring-primary-500" />
                        <input type="text" value={cp.state} onChange={e => updateCityInItem(i, ci, 'state', e.target.value)} placeholder="State"
                          className="flex-1 px-2 py-1.5 border border-gray-300 rounded text-sm focus:ring-1 focus:ring-primary-500" />
                        <input type="number" step="0.01" min="0" value={cp.price} onChange={e => updateCityInItem(i, ci, 'price', e.target.value ? Number(e.target.value) : '')} placeholder="₹ Price"
                          className="w-28 px-2 py-1.5 border border-gray-300 rounded text-sm focus:ring-1 focus:ring-primary-500" />
                        <button type="button" onClick={() => removeCityFromItem(i, ci)} className="text-red-400 hover:text-red-600"><Trash2 className="h-3.5 w-3.5" /></button>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Notes */}
        <div className="card p-6">
          <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
          <textarea value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} rows={2} placeholder="Additional notes..."
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500" />
        </div>

        {/* Actions */}
        <div className="flex gap-4 justify-end">
          <button type="button" onClick={() => navigate('/vendor-rate-contracts')} className="btn-secondary">Cancel</button>
          <button type="submit" disabled={saving} className="btn-primary disabled:opacity-50">
            {saving ? 'Saving...' : isRevise ? 'Create Revision' : isEdit ? 'Update Contract' : 'Create Contract'}
          </button>
        </div>
      </form>
    </div>
  )
}
