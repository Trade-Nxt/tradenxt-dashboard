import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Upload, X, Image as ImageIcon } from 'lucide-react'
import { toast } from 'sonner'
import { categoriesApi, productsApi } from '@/services/api'

interface Category {
  _id: string
  categoryId: string
  level1MainCategory: string
  level2SubCategory: string
  level3ProductType: string
  hsnCode: string
  fullPath: string
}

export default function CreateProductPage() {
  const navigate = useNavigate()
  const { id } = useParams()
  const isEdit = !!id

  const [loading, setLoading] = useState(false)
  const [allCategories, setAllCategories] = useState<Category[]>([])
  const [images, setImages] = useState<any[]>([])
  const [imageFiles, setImageFiles] = useState<File[]>([])
  const [uploadingImages, setUploadingImages] = useState(false)
  const [fileInputKey, setFileInputKey] = useState(0)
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
    fetchAllCategories()
    if (isEdit) {
      fetchProduct()
    }
  }, [id])

  const fetchAllCategories = async () => {
    try {
      const response = await categoriesApi.getAll({ limit: 1000 })
      console.log('Categories response:', response.data)
      setAllCategories(response.data.data?.categories || response.data.categories || [])
    } catch (error) {
      console.error('Failed to fetch categories:', error)
      toast.error('Failed to load categories')
    }
  }

  const fetchProduct = async () => {
    try {
      const response = await productsApi.getById(id!)
      const p = response.data.data || response.data.product || response.data
      
      setFormData({
        name: p.name || '',
        description: p.description || '',
        categoryId: p.categoryId?._id || p.category?._id || p.categoryId || '',
        brand: p.brand || '',
        basePrice: p.pricing?.basePrice?.toString() || p.basePrice?.toString() || '',
        mrp: p.pricing?.mrp?.toString() || p.mrp?.toString() || '',
        gstRate: p.pricing?.gstRate?.toString() || p.gstRate?.toString() || '',
        hsnCode: p.pricing?.hsnCode || p.hsnCode || p.category?.hsnCode || '',
        unit: p.inventory?.unit || p.unit || 'piece',
        minOrderQty: p.inventory?.minOrderQty?.toString() || p.minOrderQty?.toString() || '1',
        isActive: p.isActive !== undefined ? p.isActive : true
      })
      
      setImages(p.images || [])
    } catch (error) {
      console.error('Failed to fetch product:', error)
      toast.error('Failed to load product')
    }
  }

  const handleCategorySelect = (categoryId: string) => {
    const category = allCategories.find(c => c._id === categoryId)
    if (category) {
      setFormData({ 
        ...formData, 
        categoryId,
        hsnCode: category.hsnCode
      })
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setLoading(true)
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

      let productId = id
      if (isEdit) {
        await productsApi.update(id!, payload)
        toast.success('Product updated')
      } else {
        const response = await productsApi.create(payload)
        productId = response.data.product._id || response.data.data._id
        toast.success('Product created')
      }
      
      // Upload images if any
      if (imageFiles.length > 0 && productId) {
        await handleImageUpload(productId)
      }
      
      navigate('/products')
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to save product')
    } finally {
      setLoading(false)
    }
  }

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    if (files.length === 0) return
    const totalImages = images.length + imageFiles.length + files.length
    
    if (totalImages > 5) {
      toast.error('Maximum 5 images allowed')
      return
    }
    
    setImageFiles(prev => [...prev, ...files])
    setFileInputKey(prev => prev + 1)
  }

  const removeImageFile = (index: number) => {
    setImageFiles(prev => prev.filter((_, i) => i !== index))
  }

  const removeExistingImage = async (index: number) => {
    if (!id) return
    
    try {
      await productsApi.deleteImage(id, index)
      setImages(prev => prev.filter((_, i) => i !== index))
      toast.success('Image deleted')
    } catch (error) {
      toast.error('Failed to delete image')
    }
  }

  const handleImageUpload = async (productId: string) => {
    if (imageFiles.length === 0) return
    
    try {
      setUploadingImages(true)
      const formData = new FormData()
      imageFiles.forEach(file => {
        formData.append('images', file)
      })
      
      await productsApi.uploadImages(productId, formData)
      setImageFiles([])
      toast.success('Images uploaded')
    } catch (error) {
      toast.error('Failed to upload images')
    } finally {
      setUploadingImages(false)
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
              <select
                required
                value={formData.categoryId}
                onChange={(e) => handleCategorySelect(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              >
                <option value="">Select Category</option>
                {allCategories.map((cat) => (
                  <option key={cat._id} value={cat._id}>
                    {cat.level1MainCategory} &gt; {cat.level2SubCategory} &gt; {cat.level3ProductType} (HSN: {cat.hsnCode})
                  </option>
                ))}
              </select>
              <p className="text-xs text-gray-500 mt-1">
                {formData.categoryId && allCategories.find(c => c._id === formData.categoryId) && (
                  <span className="text-gray-700">
                    Selected: {allCategories.find(c => c._id === formData.categoryId)?.fullPath}
                  </span>
                )}
              </p>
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
                className="w-full px-3 py-2 border border-gray-300 rounded-lg font-mono"
                readOnly
              />
              <p className="text-xs text-gray-500 mt-1">Auto-filled from category</p>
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

            {/* Image Upload Section */}
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <ImageIcon className="inline h-4 w-4 mr-1" />
                Product Images (Max 5)
              </label>
              
              {/* Existing Images */}
              {images.length > 0 && (
                <div className="grid grid-cols-5 gap-3 mb-3">
                  {images.map((img, index) => (
                    <div key={index} className="relative group">
                      <img
                        src={img.url}
                        alt={img.alt}
                        className="w-full h-24 object-cover rounded-lg border-2 border-gray-200"
                      />
                      {img.isPrimary && (
                        <span className="absolute top-1 left-1 bg-blue-600 text-white text-xs px-2 py-0.5 rounded">Primary</span>
                      )}
                      <button
                        type="button"
                        onClick={() => removeExistingImage(index)}
                        className="absolute top-1 right-1 bg-red-500 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              
              {/* New Images Preview */}
              {imageFiles.length > 0 && (
                <div className="grid grid-cols-5 gap-3 mb-3">
                  {imageFiles.map((file, index) => (
                    <div key={index} className="relative group">
                      <img
                        src={URL.createObjectURL(file)}
                        alt={`Preview ${index + 1}`}
                        className="w-full h-24 object-cover rounded-lg border-2 border-blue-300"
                      />
                      <span className="absolute bottom-1 left-1 bg-blue-600 text-white text-xs px-2 py-0.5 rounded">New</span>
                      <button
                        type="button"
                        onClick={() => removeImageFile(index)}
                        className="absolute top-1 right-1 bg-red-500 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              
              {/* Upload Button */}
              {(images.length + imageFiles.length) < 5 && (
                <div>
                  <input
                    key={fileInputKey}
                    type="file"
                    id="images"
                    accept="image/jpeg,image/jpg,image/png"
                    multiple
                    onChange={handleImageSelect}
                    className="hidden"
                  />
                  <label
                    htmlFor="images"
                    className="flex items-center justify-center gap-2 px-4 py-3 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition-colors"
                  >
                    <Upload className="h-5 w-5 text-gray-400" />
                    <span className="text-sm text-gray-600">
                      Click to upload images ({images.length + imageFiles.length}/5)
                    </span>
                  </label>
                  <p className="text-xs text-gray-500 mt-1">PNG, JPG up to 10MB each</p>
                </div>
              )}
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
    </div>
  )
}
