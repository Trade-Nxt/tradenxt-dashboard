import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Plus, Trash2 } from 'lucide-react'
import { useNotification } from '@/hooks/useNotification'
import { clientRateCardsApi, customersApi, productsApi } from '@/services/api'

interface BranchPrice { branchId: string; price: number | '' }
interface BulkSlab { minQty: number | ''; maxQty: number | '' | null; price: number | '' }

export default function CreateClientRateCardPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = !!id

  const { notify, NotificationBanner } = useNotification()
  const [customers, setCustomers] = useState<any[]>([])
  const [branches, setBranches] = useState<any[]>([])
  const [products, setProducts] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  const [form, setForm] = useState({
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

  const [branchPricing, setBranchPricing] = useState<BranchPrice[]>([])
  const [bulkSlabs, setBulkSlabs] = useState<BulkSlab[]>([])

  // Load customers and products
  useEffect(() => {
    customersApi.getAll({ limit: 200 }).then(res => {
      const all = res.data?.customers || res.data?.data || []
      setCustomers(all.filter((c: any) => c.customerType !== 'branch'))
    })
    productsApi.getAll({ limit: 500 }).then(res => setProducts(res.data?.products || []))
  }, [])

  // Load branches when customer changes
  useEffect(() => {
    if (form.customerId) {
      customersApi.getAll({ limit: 200 }).then(res => {
        const all = res.data?.customers || res.data?.data || []
        setBranches(all.filter((c: any) => c.customerType === 'branch' && (c.parentCustomerId === form.customerId || c.parentCustomerId?._id === form.customerId)))
      })
    } else {
      setBranches([])
    }
  }, [form.customerId])

  // Load existing rate card for edit
  useEffect(() => {
    if (isEdit) {
      setLoading(true)
      clientRateCardsApi.getById(id!).then(res => {
        const rc = res.data?.data
        if (rc) {
          setForm({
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
          setBranchPricing(rc.branchPricing?.map((bp: any) => ({
            branchId: bp.branchId?._id || bp.branchId || '',
            price: bp.price
          })) || [])
          setBulkSlabs(rc.bulkSlabs?.map((bs: any) => ({ minQty: bs.minQty, maxQty: bs.maxQty, price: bs.price })) || [])
        }
      }).catch(() => notify.error('Failed to load rate card')).finally(() => setLoading(false))
    }
  }, [id])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.customerId || !form.productId || !form.basePrice || !form.validTo) {
      notify.error('Please fill all required fields')
      return
    }

    const payload = {
      ...form,
      basePrice: Number(form.basePrice),
      gstRate: Number(form.gstRate),
      moq: Number(form.moq),
      leadTimeDays: Number(form.leadTimeDays),
      branchPricing: branchPricing.filter(bp => bp.branchId && bp.price).map(bp => ({ branchId: bp.branchId, price: Number(bp.price) })),
      bulkSlabs: bulkSlabs.filter(bs => bs.minQty && bs.price).map(bs => ({ minQty: Number(bs.minQty), maxQty: bs.maxQty ? Number(bs.maxQty) : null, price: Number(bs.price) })),
    }

    try {
      setSaving(true)
      if (isEdit) {
        await clientRateCardsApi.update(id!, payload)
        notify.success('Rate card updated')
      } else {
        await clientRateCardsApi.create(payload)
        notify.success('Rate card created')
      }
      navigate('/client-rate-cards')
    } catch (err: any) {
      notify.error(err.response?.data?.error || 'Failed to save rate card')
    } finally {
      setSaving(false)
    }
  }

  const addBranchPrice = () => setBranchPricing([...branchPricing, { branchId: '', price: '' }])
  const removeBranchPrice = (i: number) => setBranchPricing(branchPricing.filter((_, idx) => idx !== i))
  const updateBranchPrice = (i: number, field: string, value: any) => {
    const updated = [...branchPricing]
    ;(updated[i] as any)[field] = value
    setBranchPricing(updated)
  }

  const addBulkSlab = () => setBulkSlabs([...bulkSlabs, { minQty: '', maxQty: '', price: '' }])
  const removeBulkSlab = (i: number) => setBulkSlabs(bulkSlabs.filter((_, idx) => idx !== i))
  const updateBulkSlab = (i: number, field: string, value: any) => {
    const updated = [...bulkSlabs]
    ;(updated[i] as any)[field] = value
    setBulkSlabs(updated)
  }

  // Filter out branches already used in branchPricing
  const availableBranches = (currentIndex: number) => {
    const usedIds = branchPricing.filter((_, i) => i !== currentIndex).map(bp => bp.branchId)
    return branches.filter(b => !usedIds.includes(b._id))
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
      {NotificationBanner}
      {/* Header */}
      <div className="flex items-center gap-4">
        <button onClick={() => navigate('/client-rate-cards')} className="p-2 hover:bg-gray-100 rounded-lg">
          <ArrowLeft className="h-5 w-5 text-gray-600" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{isEdit ? 'Edit' : 'Create'} Client Rate Card</h1>
          <p className="text-gray-600">Define item-level pricing for a client</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Customer & Product */}
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Client & Product</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                {customers.map(c => <option key={c._id} value={c._id}>{c.companyName} ({c.customerCode})</option>)}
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
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Pricing</h2>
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

        {/* Branch-wise Pricing */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Branch-wise Pricing <span className="text-sm font-normal text-gray-500">(optional overrides)</span></h2>
            <button type="button" onClick={addBranchPrice} disabled={!form.customerId || branches.length === 0}
              className="btn-secondary flex items-center gap-1 text-sm !py-1.5 !px-3 disabled:opacity-50 disabled:cursor-not-allowed">
              <Plus className="h-3.5 w-3.5" /> Add Branch
            </button>
          </div>
          {!form.customerId ? (
            <p className="text-sm text-gray-500">Select a client first to see available branches.</p>
          ) : branches.length === 0 ? (
            <p className="text-sm text-gray-500">No branches found for this client. Base price will apply.</p>
          ) : branchPricing.length === 0 ? (
            <p className="text-sm text-gray-500">No branch-specific pricing. Base price will apply to all branches.</p>
          ) : (
            <div className="space-y-3">
              {branchPricing.map((bp, i) => (
                <div key={i} className="flex gap-3 items-end">
                  <div className="flex-1">
                    <label className="block text-xs text-gray-500 mb-1">Branch</label>
                    <select value={bp.branchId} onChange={e => updateBranchPrice(i, 'branchId', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm">
                      <option value="">Select Branch</option>
                      {availableBranches(i).map(b => (
                        <option key={b._id} value={b._id}>{b.branchName || b.companyName} ({b.branchCode})</option>
                      ))}
                    </select>
                  </div>
                  <div className="w-36">
                    <label className="block text-xs text-gray-500 mb-1">Price (₹)</label>
                    <input type="number" step="0.01" min="0" value={bp.price} onChange={e => updateBranchPrice(i, 'price', e.target.value ? Number(e.target.value) : '')}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm" />
                  </div>
                  <button type="button" onClick={() => removeBranchPrice(i)} className="p-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg">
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
          <button type="button" onClick={() => navigate('/client-rate-cards')} className="btn-secondary">Cancel</button>
          <button type="submit" disabled={saving} className="btn-primary disabled:opacity-50">
            {saving ? 'Saving...' : isEdit ? 'Update Rate Card' : 'Create Rate Card'}
          </button>
        </div>
      </form>
    </div>
  )
}
