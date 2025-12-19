import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Plus } from 'lucide-react'
import { toast } from 'sonner'
import axios from 'axios'

interface Category {
  _id: string
  name: string
  code: string
}

export default function CreateProductPage() {
  const navigate = useNavigate()
  const { id } = useParams()
  const isEdit = !!id

  const [loading, setLoading] = useState(false)
  const [categories, setCategories] = useState<Category[]>([])
  const [showCategoryModal, setShowCategoryModal] = useState(false)
  const [newCategoryName, setNewCategoryName] = useState('')
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    categoryId: '',
    brand: '',
    basePrice: '',
    mrp: '',
    gstRate: '',
    hsnCode: '',
    unit: 'piece',
    minOrderQty: '1',
    isActive: true
  })

  useEffect(() => {
    fetchCategories()
    if (isEdit) {
      fetchProduct()
    }
  }, [id])

  const fetchCategories = async () => {
    try {
      const token = localStorage.getItem('adminToken')
      const response = await axios.get('/api/v1/categories', {
        params: { limit: 100 },
        headers: { Authorization: `Bearer ${token}` }
      })
      setCategories(response.data.categories || [])
    } catch (error) {
      console.error('Failed to fetch categories')
    }
  }

  const fetchProduct = async () => {
    try {
      const token = localStorage.getItem('adminToken')
      const response = await axios.get(`/api/v1/products/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      
      console.log('Product API Response:', response.data)
      
      // Handle different response structures
      const p = response.data.data || response.data.product || response.data
      
      setFormData({
        name: p.name || '',
        description: p.description || '',
        categoryId: p.categoryId?._id || p.category?._id || p.categoryId || '',
        brand: p.brand || '',
        basePrice: p.pricing?.basePrice?.toString() || p.basePrice?.toString() || '',
        mrp: p.pricing?.mrp?.toString() || p.mrp?.toString() || '',
        gstRate: p.pricing?.gstRate?.toString() || p.gstRate?.toString() || '',
        hsnCode: p.pricing?.hsnCode || p.hsnCode || '',
        unit: p.inventory?.unit || p.unit || 'piece',
        minOrderQty: p.inventory?.minOrderQty?.toString() || p.minOrderQty?.toString() || '1',
        isActive: p.isActive !== undefined ? p.isActive : true
      })
    } catch (error) {
      console.error('Failed to fetch product:', error)
      toast.error('Failed to load product')
    }
  }

  const handleCreateCategory = async () => {
    try {
      const token = localStorage.getItem('adminToken')
      const response = await axios.post('/api/v1/categories', {
        name: newCategoryName,
        isActive: true
      }, {
        headers: { Authorization: `Bearer ${token}` }
      })
      toast.success('Category created')
      setShowCategoryModal(false)
      setNewCategoryName('')
      fetchCategories()
      setFormData({ ...formData, categoryId: response.data.category._id })
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to create category')
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setLoading(true)
      const token = localStorage.getItem('adminToken')
      const payload = {
        name: formData.name,
        description: formData.description,
        categoryId: formData.categoryId,
        brand: formData.brand,
        pricing: {
          basePrice: parseFloat(formData.basePrice),
          mrp: formData.mrp ? parseFloat(formData.mrp) : undefined,
          gstRate: parseFloat(formData.gstRate),
          hsnCode: formData.hsnCode
        },
        inventory: {
          unit: formData.unit,
          minOrderQty: parseInt(formData.minOrderQty)
        },
        isActive: formData.isActive
      }

      if (isEdit) {
        await axios.put(`/api/v1/products/${id}`, payload, {
          headers: { Authorization: `Bearer ${token}` }
        })
        toast.success('Product updated')
      } else {
        await axios.post('/api/v1/products', payload, {
          headers: { Authorization: `Bearer ${token}` }
        })
        toast.success('Product created')
      }
      navigate('/products')
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to save product')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto py-6 px-4">
      <button
        onClick={() => navigate('/products')}
        className="flex items-center text-gray-600 hover:text-gray-900 mb-4"
      >
        <ArrowLeft className="h-4 w-4 mr-2" />
        Back to Products
      </button>

      <div className="card p-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">
          {isEdit ? 'Edit Product' : 'Create New Product'}
        </h1>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">Product Name *</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              />
            </div>

            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">Category *</label>
              <div className="flex gap-2">
                <select
                  required
                  value={formData.categoryId}
                  onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg"
                >
                  <option value="">Select Category</option>
                  {categories.map((cat) => (
                    <option key={cat._id} value={cat._id}>{cat.name}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setShowCategoryModal(true)}
                  className="btn-secondary flex items-center gap-1"
                >
                  <Plus className="h-4 w-4" />
                  New
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Brand</label>
              <input
                type="text"
                value={formData.brand}
                onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Unit *</label>
              <select
                required
                value={formData.unit}
                onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              >
                <option value="piece">Piece</option>
                <option value="kg">Kg</option>
                <option value="meter">Meter</option>
                <option value="liter">Liter</option>
                <option value="box">Box</option>
                <option value="set">Set</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Base Price *</label>
              <input
                type="number"
                step="0.01"
                required
                value={formData.basePrice}
                onChange={(e) => setFormData({ ...formData, basePrice: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">MRP</label>
              <input
                type="number"
                step="0.01"
                value={formData.mrp}
                onChange={(e) => setFormData({ ...formData, mrp: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">GST Rate (%) *</label>
              <input
                type="number"
                step="0.01"
                required
                value={formData.gstRate}
                onChange={(e) => setFormData({ ...formData, gstRate: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">HSN Code *</label>
              <input
                type="text"
                required
                value={formData.hsnCode}
                onChange={(e) => setFormData({ ...formData, hsnCode: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Min Order Qty *</label>
              <input
                type="number"
                required
                value={formData.minOrderQty}
                onChange={(e) => setFormData({ ...formData, minOrderQty: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              />
            </div>

            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              />
            </div>

            <div className="col-span-2 flex items-center">
              <input
                type="checkbox"
                id="isActive"
                checked={formData.isActive}
                onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                className="h-4 w-4 text-primary-600 rounded"
              />
              <label htmlFor="isActive" className="ml-2 text-sm text-gray-900">Active</label>
            </div>
          </div>

          <div className="flex gap-4">
            <button type="button" onClick={() => navigate('/products')} className="btn-secondary flex-1">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="btn-primary flex-1">
              {loading ? 'Saving...' : isEdit ? 'Update Product' : 'Create Product'}
            </button>
          </div>
        </form>
      </div>

      {/* Create Category Modal */}
      {showCategoryModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-xl font-bold mb-4">Create New Category</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Category Name</label>
                <input
                  type="text"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  placeholder="Enter category name"
                />
              </div>
              <div className="flex gap-2">
                <button onClick={() => setShowCategoryModal(false)} className="btn-secondary flex-1">
                  Cancel
                </button>
                <button onClick={handleCreateCategory} className="btn-primary flex-1">
                  Create
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
