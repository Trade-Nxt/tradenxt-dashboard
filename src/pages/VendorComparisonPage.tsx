import { useState, useEffect } from 'react'
import { Search, Trophy, TrendingUp, Clock, Star, Shield, IndianRupee, MapPin, Package } from 'lucide-react'
import { toast } from 'sonner'
import { vendorComparisonApi, productsApi } from '@/services/api'

interface ComparisonResult {
  vendor: { _id: string; vendorCode: string; companyName: string; city: string; state: string }
  pricing: { effectivePrice: number | null; gstRate: number; gstAmount: number; totalWithGst: number | null; unit: string; moq: number; source: any; hasPricing: boolean }
  delivery: { leadTimeDays: number; expectedDeliveryDate: string }
  performance: { totalOrders: number; completedOrders: number; onTimeDeliveryRate: number; averageRating: number; acceptanceRate: number; slaComplianceRate: number }
  scores: { price: number; leadTime: number; onTimeDelivery: number; rating: number; slaCompliance: number; total: number }
  capacity: { available: boolean }
}

export default function VendorComparisonPage() {
  const [products, setProducts] = useState<any[]>([])
  const [productId, setProductId] = useState('')
  const [city, setCity] = useState('')
  const [state, setState] = useState('')
  const [pincode, setPincode] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<any>(null)

  useEffect(() => {
    productsApi.getAll({ limit: 500 }).then(res => setProducts(res.data?.products || []))
  }, [])

  const handleCompare = async () => {
    if (!productId) { toast.error('Select a product'); return }
    try {
      setLoading(true)
      const res = await vendorComparisonApi.compareForProduct({ productId, city, state, pincode, quantity })
      setResult(res.data?.data || null)
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Comparison failed')
    } finally { setLoading(false) }
  }

  const scoreBar = (score: number, max: number = 100) => {
    const pct = Math.min(100, (score / max) * 100)
    const color = pct >= 70 ? 'bg-green-500' : pct >= 40 ? 'bg-yellow-500' : 'bg-red-500'
    return (
      <div className="flex items-center gap-2">
        <div className="w-16 h-1.5 bg-gray-200 rounded-full overflow-hidden">
          <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
        </div>
        <span className="text-xs text-gray-600 w-8">{score}</span>
      </div>
    )
  }

  const vendors: ComparisonResult[] = result?.vendors || []

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Vendor Comparison</h1>
        <p className="text-gray-600">Compare vendors by price, delivery, and performance</p>
      </div>

      {/* Search Form */}
      <div className="card p-6">
        <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Product *</label>
            <select value={productId} onChange={e => setProductId(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm">
              <option value="">Select Product</option>
              {products.map(p => <option key={p._id} value={p._id}>{p.name} ({p.sku})</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">City</label>
            <input type="text" value={city} onChange={e => setCity(e.target.value)} placeholder="e.g. Mumbai"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">State</label>
            <input type="text" value={state} onChange={e => setState(e.target.value)} placeholder="e.g. Maharashtra"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Quantity</label>
            <input type="number" min="1" value={quantity} onChange={e => setQuantity(Number(e.target.value) || 1)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm" />
          </div>
          <div className="flex items-end">
            <button onClick={handleCompare} disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2 disabled:opacity-50">
              {loading ? <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" /> : <Search className="h-4 w-4" />}
              Compare
            </button>
          </div>
        </div>
      </div>

      {/* Results */}
      {result && (
        <>
          {/* Summary */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="card p-4 flex items-center gap-3">
              <div className="bg-primary-50 p-2.5 rounded-lg"><Package className="h-5 w-5 text-primary-600" /></div>
              <div>
                <p className="text-xs text-gray-500">Product</p>
                <p className="text-sm font-bold text-gray-900">{result.product?.name}</p>
              </div>
            </div>
            <div className="card p-4 flex items-center gap-3">
              <div className="bg-blue-50 p-2.5 rounded-lg"><MapPin className="h-5 w-5 text-blue-600" /></div>
              <div>
                <p className="text-xs text-gray-500">Eligible Vendors</p>
                <p className="text-sm font-bold text-gray-900">{result.totalEligible}</p>
              </div>
            </div>
            <div className="card p-4 flex items-center gap-3">
              <div className="bg-green-50 p-2.5 rounded-lg"><IndianRupee className="h-5 w-5 text-green-600" /></div>
              <div>
                <p className="text-xs text-gray-500">With Pricing</p>
                <p className="text-sm font-bold text-gray-900">{result.withPricing}</p>
              </div>
            </div>
            {result.bestVendor && (
              <div className="card p-4 flex items-center gap-3 ring-2 ring-green-200 bg-green-50">
                <div className="bg-green-100 p-2.5 rounded-lg"><Trophy className="h-5 w-5 text-green-700" /></div>
                <div>
                  <p className="text-xs text-green-700 font-medium">Recommended</p>
                  <p className="text-sm font-bold text-green-900">{result.bestVendor.companyName}</p>
                </div>
              </div>
            )}
          </div>

          {/* Vendor Cards */}
          {vendors.length === 0 ? (
            <div className="card p-12 text-center text-gray-500">No eligible vendors found for this product and location.</div>
          ) : (
            <div className="space-y-4">
              {vendors.map((v, idx) => (
                <div key={v.vendor._id} className={`card p-6 ${idx === 0 ? 'ring-2 ring-green-300' : ''}`}>
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      {idx === 0 && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-semibold bg-green-100 text-green-800 rounded-full">
                          <Trophy className="h-3 w-3" /> Best Match
                        </span>
                      )}
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">{v.vendor.companyName}</h3>
                        <p className="text-sm text-gray-500">{v.vendor.vendorCode} • {v.vendor.city}{v.vendor.state ? `, ${v.vendor.state}` : ''}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-gray-900">{v.scores.total}</p>
                      <p className="text-xs text-gray-500">Overall Score</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-5 gap-6">
                    {/* Pricing */}
                    <div>
                      <p className="text-xs text-gray-500 mb-1 flex items-center gap-1"><IndianRupee className="h-3 w-3" /> Price</p>
                      {v.pricing.hasPricing ? (
                        <>
                          <p className="text-lg font-bold text-gray-900">₹{v.pricing.effectivePrice?.toLocaleString()}<span className="text-xs font-normal text-gray-500">/{v.pricing.unit}</span></p>
                          <p className="text-xs text-gray-500">GST {v.pricing.gstRate}% → ₹{v.pricing.totalWithGst?.toLocaleString()}</p>
                          <span className={`inline-flex mt-1 px-1.5 py-0.5 text-xs rounded ${v.pricing.source?.type === 'contract' ? 'bg-purple-50 text-purple-700' : 'bg-blue-50 text-blue-700'}`}>
                            {v.pricing.source?.type === 'contract' ? `Contract ${v.pricing.source.contractNumber}` : 'Rate Card'}
                          </span>
                        </>
                      ) : (
                        <p className="text-sm text-gray-400">No pricing</p>
                      )}
                    </div>

                    {/* Delivery */}
                    <div>
                      <p className="text-xs text-gray-500 mb-1 flex items-center gap-1"><Clock className="h-3 w-3" /> Delivery</p>
                      <p className="text-lg font-bold text-gray-900">{v.delivery.leadTimeDays} days</p>
                      <p className="text-xs text-gray-500">Est. {v.delivery.expectedDeliveryDate}</p>
                      <p className="text-xs text-gray-500">MOQ: {v.pricing.moq}</p>
                    </div>

                    {/* Performance */}
                    <div>
                      <p className="text-xs text-gray-500 mb-1 flex items-center gap-1"><TrendingUp className="h-3 w-3" /> Performance</p>
                      <p className="text-sm text-gray-900">{v.performance.completedOrders}/{v.performance.totalOrders} orders</p>
                      <p className="text-xs text-gray-500">On-time: {v.performance.onTimeDeliveryRate}%</p>
                      <div className="flex items-center gap-1 mt-0.5">
                        <Star className="h-3 w-3 text-yellow-500" />
                        <span className="text-xs text-gray-700">{v.performance.averageRating}/5</span>
                      </div>
                    </div>

                    {/* Capacity */}
                    <div>
                      <p className="text-xs text-gray-500 mb-1 flex items-center gap-1"><Shield className="h-3 w-3" /> Capacity</p>
                      <span className={`inline-flex px-2 py-0.5 text-xs font-semibold rounded-full ${v.capacity.available ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-700'}`}>
                        {v.capacity.available ? 'Available' : 'At Capacity'}
                      </span>
                    </div>

                    {/* Score Breakdown */}
                    <div>
                      <p className="text-xs text-gray-500 mb-2">Score Breakdown</p>
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-gray-600">Price</span>{scoreBar(v.scores.price)}
                        </div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-gray-600">Lead Time</span>{scoreBar(v.scores.leadTime)}
                        </div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-gray-600">On-Time</span>{scoreBar(v.scores.onTimeDelivery)}
                        </div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-gray-600">Rating</span>{scoreBar(v.scores.rating)}
                        </div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-gray-600">SLA</span>{scoreBar(v.scores.slaCompliance)}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Weights Info */}
          {result.weights && (
            <div className="card p-4">
              <p className="text-xs text-gray-500">
                Scoring weights: Price {result.weights.PRICE * 100}% • Lead Time {result.weights.LEAD_TIME * 100}% • On-Time Delivery {result.weights.ON_TIME_DELIVERY * 100}% • Rating {result.weights.RATING * 100}% • SLA {result.weights.SLA_COMPLIANCE * 100}%
              </p>
            </div>
          )}
        </>
      )}
    </div>
  )
}
