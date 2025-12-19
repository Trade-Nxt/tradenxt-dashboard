import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Plus, Trash2, Edit2 } from 'lucide-react'
import { toast } from 'sonner'
import axios from 'axios'

interface Product {
  _id: string
  name: string
  sku: string
  pricing: {
    basePrice: number
    mrp: number
    gstRate: number
    hsnCode: string
  }
}

interface CatalogEntry {
  _id: string
  productId: Product
  customPrice: number
  isActive: boolean
  activeFrom?: string
  activeTo?: string
}

export default function CustomerCatalogPage() {
  const { customerId } = useParams()
  const navigate = useNavigate()
  const [catalog, setCatalog] = useState<CatalogEntry[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [showAddModal, setShowAddModal] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState('')
  const [priceType, setPriceType] = useState<'fixed' | 'percentage'>('fixed')
  const [customPrice, setCustomPrice] = useState('')
  const [percentage, setPercentage] = useState('')
  const [activeFrom, setActiveFrom] = useState('')
  const [activeTo, setActiveTo] = useState('')
  const [editingEntry, setEditingEntry] = useState<CatalogEntry | null>(null)
  const [deleteEntryId, setDeleteEntryId] = useState<string | null>(null)

  useEffect(() => {
    fetchCatalog()
    fetchProducts()
  }, [customerId])

  const fetchCatalog = async () => {
    try {
      setLoading(true)
      const token = localStorage.getItem('adminToken')
      const response = await axios.get('/api/v1/pricing', {
        params: { customerId, limit: 100 },
        headers: { Authorization: `Bearer ${token}` }
      })
      setCatalog(response.data.entries || [])
    } catch (error) {
      toast.error('Failed to load catalog')
    } finally {
      setLoading(false)
    }
  }

  const fetchProducts = async () => {
    try {
      const token = localStorage.getItem('adminToken')
      const response = await axios.get('/api/v1/products', {
        params: { limit: 100 },
        headers: { Authorization: `Bearer ${token}` }
      })
      setProducts(response.data.products || [])
    } catch (error) {
      console.error('Failed to load products')
    }
  }

  const handleAdd = async () => {
    try {
      const token = localStorage.getItem('adminToken')
      const selectedProd = products.find(p => p._id === selectedProduct)
      let finalPrice = 0
      
      if (priceType === 'fixed') {
        finalPrice = parseFloat(customPrice)
      } else {
        const basePrice = selectedProd?.pricing?.basePrice || 0
        finalPrice = basePrice + (basePrice * parseFloat(percentage) / 100)
      }
      
      const payload: any = {
        customerId,
        productId: selectedProduct,
        customPrice: finalPrice
      }
      if (activeFrom) payload.activeFrom = activeFrom
      if (activeTo) payload.activeTo = activeTo
      await axios.post('/api/v1/pricing', payload, {
        headers: { Authorization: `Bearer ${token}` }
      })
      toast.success('Product added to catalog')
      setShowAddModal(false)
      setSelectedProduct('')
      setPriceType('fixed')
      setCustomPrice('')
      setPercentage('')
      setActiveFrom('')
      setActiveTo('')
      fetchCatalog()
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to add product')
    }
  }

  const handleUpdate = async () => {
    if (!editingEntry) return
    try {
      const token = localStorage.getItem('adminToken')
      const payload: any = { customPrice: parseFloat(customPrice) }
      if (activeFrom) payload.activeFrom = activeFrom
      if (activeTo) payload.activeTo = activeTo
      await axios.put(`/api/v1/pricing/${editingEntry._id}`, payload, {
        headers: { Authorization: `Bearer ${token}` }
      })
      toast.success('Price updated')
      setEditingEntry(null)
      setCustomPrice('')
      setActiveFrom('')
      setActiveTo('')
      fetchCatalog()
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to update price')
    }
  }

  const handleToggle = async (id: string) => {
    try {
      const token = localStorage.getItem('adminToken')
      await axios.patch(`/api/v1/pricing/${id}/toggle`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      })
      toast.success('Status updated')
      fetchCatalog()
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to update status')
    }
  }

  const handleDelete = async (entryId: string) => {
    try {
      const token = localStorage.getItem('adminToken')
      await axios.delete(`/api/v1/pricing/${entryId}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      toast.success('Product removed from catalog')
      setDeleteEntryId(null)
      fetchCatalog()
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to remove product')
    }
  }

  return (
    <div className="max-w-6xl mx-auto py-6 px-4">
      <button
        onClick={() => navigate('/customers')}
        className="flex items-center text-gray-600 hover:text-gray-900 mb-4"
      >
        <ArrowLeft className="h-4 w-4 mr-2" />
        Back to Customers
      </button>

      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Customer Product Catalog</h1>
        <button
          onClick={() => setShowAddModal(true)}
          className="btn-primary flex items-center gap-2"
        >
          <Plus className="h-4 w-4" />
          Add Product
        </button>
      </div>

      <div className="card">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">SKU</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Product Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Custom Price</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Active Period</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-6 py-4 text-center">
                    <div className="flex justify-center">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-600"></div>
                    </div>
                  </td>
                </tr>
              ) : catalog.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-4 text-center text-gray-500">No products in catalog</td>
                </tr>
              ) : (
                catalog.map((entry) => (
                  <tr key={entry._id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {entry.productId?.sku}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {entry.productId?.name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      ₹{entry.customPrice.toFixed(2)}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {entry.activeFrom || entry.activeTo ? (
                        <div className="text-xs">
                          {entry.activeFrom && <div>From: {new Date(entry.activeFrom).toLocaleDateString()}</div>}
                          {entry.activeTo && <div>To: {new Date(entry.activeTo).toLocaleDateString()}</div>}
                        </div>
                      ) : (
                        <span className="text-gray-400">Always</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <button
                        onClick={() => handleToggle(entry._id)}
                        className={`px-2 py-1 text-xs rounded-full ${entry.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}
                      >
                        {entry.isActive ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => {
                            setEditingEntry(entry)
                            setCustomPrice(entry.customPrice.toString())
                            setActiveFrom(entry.activeFrom ? entry.activeFrom.split('T')[0] : '')
                            setActiveTo(entry.activeTo ? entry.activeTo.split('T')[0] : '')
                          }}
                          className="text-primary-600 hover:text-primary-900"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setDeleteEntryId(entry._id)}
                          className="text-red-600 hover:text-red-900"
                          title="Remove from Catalog"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Product Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-xl font-bold mb-4">Add Product to Catalog</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Product</label>
                <select
                  value={selectedProduct}
                  onChange={(e) => setSelectedProduct(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                >
                  <option value="">Select Product</option>
                  {products.map((p) => (
                    <option key={p._id} value={p._id}>{p.name} ({p.sku})</option>
                  ))}
                </select>
              </div>
              {selectedProduct && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Base Price</label>
                  <input
                    type="text"
                    value={`₹${products.find(p => p._id === selectedProduct)?.pricing?.basePrice.toFixed(2) || '0.00'}`}
                    disabled
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100"
                  />
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Price Type</label>
                <div className="flex gap-4">
                  <label className="flex items-center">
                    <input
                      type="radio"
                      value="fixed"
                      checked={priceType === 'fixed'}
                      onChange={(e) => setPriceType(e.target.value as 'fixed')}
                      className="mr-2"
                    />
                    Fixed Price
                  </label>
                  <label className="flex items-center">
                    <input
                      type="radio"
                      value="percentage"
                      checked={priceType === 'percentage'}
                      onChange={(e) => setPriceType(e.target.value as 'percentage')}
                      className="mr-2"
                    />
                    Percentage Margin
                  </label>
                </div>
              </div>
              {priceType === 'fixed' ? (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Custom Price</label>
                  <input
                    type="number"
                    step="0.01"
                    value={customPrice}
                    onChange={(e) => setCustomPrice(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    placeholder="Enter price"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Margin %</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={percentage}
                    onChange={(e) => setPercentage(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    placeholder="Enter margin percentage"
                  />
                  {percentage && selectedProduct && (
                    <p className="text-sm text-gray-600 mt-1">
                      Final Price: ₹{(products.find(p => p._id === selectedProduct)?.pricing?.basePrice! * (1 + parseFloat(percentage) / 100)).toFixed(2)}
                    </p>
                  )}
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Active From (Optional)</label>
                <input
                  type="date"
                  value={activeFrom}
                  onChange={(e) => setActiveFrom(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Active To (Optional)</label>
                <input
                  type="date"
                  value={activeTo}
                  onChange={(e) => setActiveTo(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                />
              </div>
              <div className="flex gap-2">
                <button onClick={() => setShowAddModal(false)} className="btn-secondary flex-1">
                  Cancel
                </button>
                <button onClick={handleAdd} className="btn-primary flex-1">
                  Add
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Price Modal */}
      {editingEntry && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-xl font-bold mb-4">Edit Price</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Product</label>
                <input
                  type="text"
                  value={editingEntry.productId?.name}
                  disabled
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Custom Price</label>
                <input
                  type="number"
                  step="0.01"
                  value={customPrice}
                  onChange={(e) => setCustomPrice(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Active From (Optional)</label>
                <input
                  type="date"
                  value={activeFrom}
                  onChange={(e) => setActiveFrom(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Active To (Optional)</label>
                <input
                  type="date"
                  value={activeTo}
                  onChange={(e) => setActiveTo(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                />
              </div>
              <div className="flex gap-2">
                <button onClick={() => setEditingEntry(null)} className="btn-secondary flex-1">
                  Cancel
                </button>
                <button onClick={handleUpdate} className="btn-primary flex-1">
                  Update
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteEntryId && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-xl font-bold mb-4 text-gray-900">Remove Product</h2>
            <p className="text-gray-600 mb-6">
              Are you sure you want to remove this product from the customer catalog? This action cannot be undone.
            </p>
            <div className="flex gap-4">
              <button 
                onClick={() => setDeleteEntryId(null)}
                className="btn-secondary flex-1"
              >
                Cancel
              </button>
              <button 
                onClick={() => handleDelete(deleteEntryId)}
                className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg flex-1"
              >
                Remove
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
