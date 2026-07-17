import { useState, useEffect, useRef } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Upload, X, Image as ImageIcon, Loader2, CheckCircle2, AlertCircle } from 'lucide-react'
import { toast } from 'sonner'
import { categoriesApi, productsApi, api } from '@/services/api'
import axios from 'axios'

type ImageUploadStatus = 'pending' | 'getting-url' | 'uploading' | 'confirming' | 'ready' | 'failed'

interface ImageUploadState {
  file: File
  status: ImageUploadStatus
  error?: string
  previewUrl: string
}

const UNITS = [
  {
    group: 'Weight',
    options: [
      { value: 'mg',      label: 'Milligram (mg)' },
      { value: 'gram',    label: 'Gram (g)' },
      { value: 'kg',      label: 'Kilogram (kg)' },
      { value: 'quintal', label: 'Quintal (100 kg)' },
      { value: 'ton',     label: 'Metric Ton (MT)' },
    ]
  },
  {
    group: 'Volume / Liquid',
    options: [
      { value: 'ml',          label: 'Milliliter (ml)' },
      { value: 'cl',          label: 'Centiliter (cl)' },
      { value: 'liter',       label: 'Liter (L)' },
      { value: 'gallon',      label: 'Gallon' },
      { value: 'barrel',      label: 'Barrel' },
      { value: 'cubic_meter', label: 'Cubic Meter (m³)' },
    ]
  },
  {
    group: 'Length / Area',
    options: [
      { value: 'mm',      label: 'Millimeter (mm)' },
      { value: 'cm',      label: 'Centimeter (cm)' },
      { value: 'meter',   label: 'Meter (m)' },
      { value: 'foot',    label: 'Foot (ft)' },
      { value: 'yard',    label: 'Yard (yd)' },
      { value: 'inch',    label: 'Inch (in)' },
      { value: 'sqft',    label: 'Square Foot (sq ft)' },
      { value: 'sqmeter', label: 'Square Meter (sq m)' },
    ]
  },
  {
    group: 'Packaging / Count',
    options: [
      { value: 'piece',   label: 'Piece (Pc)' },
      { value: 'dozen',   label: 'Dozen (12 Pcs)' },
      { value: 'gross',   label: 'Gross (144 Pcs)' },
      { value: 'pair',    label: 'Pair' },
      { value: 'set',     label: 'Set' },
      { value: 'kit',     label: 'Kit' },
      { value: 'box',     label: 'Box' },
      { value: 'carton',  label: 'Carton' },
      { value: 'bundle',  label: 'Bundle' },
      { value: 'roll',    label: 'Roll' },
      { value: 'bag',     label: 'Bag' },
      { value: 'sack',    label: 'Sack' },
      { value: 'tin',     label: 'Tin' },
      { value: 'can',     label: 'Can' },
      { value: 'bottle',  label: 'Bottle' },
      { value: 'drum',    label: 'Drum' },
      { value: 'pallet',  label: 'Pallet' },
      { value: 'strip',   label: 'Strip' },
      { value: 'pack',    label: 'Pack' },
    ]
  },
  {
    group: 'Energy / Other',
    options: [
      { value: 'kwh',  label: 'Kilowatt Hour (kWh)' },
      { value: 'unit', label: 'Unit' },
    ]
  },
]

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
  const [imageUploads, setImageUploads] = useState<ImageUploadState[]>([])
  const [uploadingImages, setUploadingImages] = useState(false)
  const [fileInputKey, setFileInputKey] = useState(0)
  const [categoryMargins, setCategoryMargins] = useState<Record<string, number>>({})
  const [itemOverride, setItemOverride] = useState<{ overrideMargin: number; skipMrpCap: boolean } | null>(null)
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
    packSize: 1,
    packLabel: '',
    packUom: '',
    isActive: true,
    inStock: true
  })

  useEffect(() => {
    fetchAllCategories()
    fetchCategoryMargins()
    if (isEdit) {
      fetchProduct()
      fetchItemOverride()
    }
  }, [id])

  // Revoke preview URLs on unmount
  const imageUploadsRef = useRef(imageUploads)
  imageUploadsRef.current = imageUploads
  useEffect(() => {
    return () => { imageUploadsRef.current.forEach(u => URL.revokeObjectURL(u.previewUrl)) }
  }, [])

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

  const fetchCategoryMargins = async () => {
    try {
      const response = await api.get('/margins/category')
      const margins = response.data.data || []
      const map: Record<string, number> = {}
      margins.forEach((m: any) => {
        if (m.categoryName) map[m.categoryName.toLowerCase()] = m.marginDefault
      })
      setCategoryMargins(map)
    } catch (error) {
      // Non-critical — margins just won't show
    }
  }

  const fetchItemOverride = async () => {
    try {
      const response = await api.get('/margins/item-override')
      const overrides = response.data.data || []
      const match = overrides.find((o: any) => (o.productId?._id || o.productId) === id)
      if (match) setItemOverride({ overrideMargin: match.overrideMargin, skipMrpCap: match.skipMrpCap })
    } catch (error) {
      // Non-critical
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
        packSize: p.inventory?.packSize ?? 1,
        packLabel: p.inventory?.packLabel ?? '',
        packUom: p.inventory?.packUom ?? '',
        isActive: p.isActive !== undefined ? p.isActive : true,
        inStock: p.inventory?.inStock !== undefined ? p.inventory.inStock : true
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
          minOrderQty: parseInt(formData.minOrderQty),
          packSize: Number(formData.packSize) || 1,
          packLabel: formData.packLabel.trim(),
          packUom: formData.packUom,
          inStock: formData.inStock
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
      if (imageUploads.filter(u => u.status === 'pending').length > 0 && productId) {
        const allClean = await handleImageUpload(productId)
        if (!allClean) {
          toast.warning('Product saved. Some images failed — check image status before leaving.')
          return
        }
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
    const totalImages = images.length + imageUploads.length + files.length
    if (totalImages > 5) { toast.error('Maximum 5 images allowed'); return }
    for (const file of files) {
      if (!['image/jpeg', 'image/png', 'image/jpg'].includes(file.type)) {
        toast.error(`${file.name}: Only JPEG and PNG images are allowed.`); return
      }
      if (file.size > 10 * 1024 * 1024) {
        toast.error(`${file.name}: File exceeds 10MB limit.`); return
      }
    }
    setImageUploads(prev => [...prev, ...files.map(file => ({
      file, status: 'pending' as ImageUploadStatus, previewUrl: URL.createObjectURL(file)
    }))])
    setFileInputKey(prev => prev + 1)
  }

  const removeImageUpload = (index: number) => {
    setImageUploads(prev => {
      URL.revokeObjectURL(prev[index]?.previewUrl)
      return prev.filter((_, i) => i !== index)
    })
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

  const uploadSingleImage = async (upload: ImageUploadState, index: number, productId: string, categoryId: string) => {
    const setStatus = (status: ImageUploadStatus, error?: string) =>
      setImageUploads(prev => prev.map((u, i) => i === index ? { ...u, status, error } : u))

    try {
      setStatus('getting-url')
      const { data: { uploadUrl, key, imageUrls } } = await api.post('/images/upload-url', {
        categoryId,
        productId,
        fileName: upload.file.name,
        contentType: upload.file.type
      })

      setStatus('uploading')
      await axios.put(uploadUrl, upload.file, { headers: { 'Content-Type': upload.file.type } })

      setStatus('confirming')
      const imagePrefix = key.replace(/\.[^/.]+$/, '')
      const CONFIRM_RETRIES = 2
      const CONFIRM_RETRY_DELAY = 3000
      let lastError = ''
      for (let attempt = 0; attempt <= CONFIRM_RETRIES; attempt++) {
        if (attempt > 0) await new Promise(r => setTimeout(r, CONFIRM_RETRY_DELAY))
        try {
          const { data } = await api.post('/images/confirm', { productId, imagePrefix, imageUrls })
          setStatus('ready')
          return { success: true, image: data.url }
        } catch (err: any) {
          if (err.response?.status === 425 && attempt < CONFIRM_RETRIES) {
            lastError = '425'
            continue // retry
          }
          lastError = err.response?.status === 425
            ? 'Image processing is taking longer than expected. Please try confirming again.'
            : (err.response?.data?.error || err.message || 'Confirm failed')
          break
        }
      }
      setStatus('failed', lastError)
      return { success: false }
    } catch (err: any) {
      setStatus('failed', err.response?.data?.error || err.message || 'Upload failed')
      return { success: false }
    }
  }

  const handleImageUpload = async (productId: string): Promise<boolean> => {
    const pending = imageUploads.filter(u => u.status === 'pending')
    if (pending.length === 0) return true
    setUploadingImages(true)
    try {
      // Fetch product once to get categoryId for all uploads
      const productRes = await productsApi.getById(productId)
      const p = productRes.data.data || productRes.data.product || productRes.data
      const categoryId = p.categoryId?.categoryId || p.category?.categoryId || ''
      if (!categoryId) { toast.error('Product has no valid category'); return false }

      const results = await Promise.all(
        imageUploads.map((u, i) => u.status === 'pending' ? uploadSingleImage(u, i, productId, categoryId) : Promise.resolve(null))
      )
      const succeeded = results.filter(r => r?.success).length
      const failed = results.filter(r => r && !r.success).length
      if (succeeded > 0) toast.success(`${succeeded} image(s) uploaded successfully`)
      if (failed > 0) toast.error(`${failed} image(s) failed to upload`)
      const newImages = results.filter(r => r?.success && r.image).map(r => r!.image)
      if (newImages.length > 0) setImages(prev => [...prev, ...newImages])
      setImageUploads(prev => prev.filter(u => u.status !== 'ready'))
      return failed === 0
    } finally {
      setUploadingImages(false)
    }
  }

  return (
    <div className="space-y-6">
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
                <option value="">Select Unit</option>
                {UNITS.map(group => (
                  <optgroup key={group.group} label={group.group}>
                    {group.options.map(opt => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>

            {/* Pack Size and Pack Label */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Pack Size</label>
              <input
                type="number"
                min="0.001"
                step="0.001"
                placeholder="1"
                value={formData.packSize}
                onChange={(e) => setFormData({ ...formData, packSize: parseFloat(e.target.value) || 1 })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              />
              <p className="text-xs text-gray-500 mt-1">How many base units per selling unit (e.g. 4 for a 4-Ltr tin)</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Pack Label</label>
              <input
                type="text"
                maxLength={50}
                placeholder="e.g. Tin, Bottle, Sack, Roll"
                value={formData.packLabel}
                onChange={(e) => setFormData({ ...formData, packLabel: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              />
              <p className="text-xs text-gray-500 mt-1">Name of the sellable unit (e.g. Tin, Bottle, Sack)</p>
            </div>

            {/* Selling unit preview */}
            {formData.unit && (
              <div className="col-span-2">
                {(() => {
                  const selectedUnitLabel = UNITS.flatMap(g => g.options).find(o => o.value === formData.unit)?.label ?? formData.unit
                  const preview = (formData.packSize > 1 || formData.packLabel)
                    ? `Selling unit: per ${formData.packLabel || 'unit'} (${formData.packSize} ${selectedUnitLabel})`
                    : `Selling unit: per ${selectedUnitLabel}`
                  return <p className="text-xs text-gray-400 italic">{preview}</p>
                })()}
              </div>
            )}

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

            {/* Selling Price Preview */}
            {formData.basePrice && formData.categoryId && (() => {
              const selectedCat = allCategories.find(c => c._id === formData.categoryId);
              const level1 = selectedCat?.level1MainCategory || '';
              const catMarginPct = categoryMargins[level1.toLowerCase()] || 0;
              const hasItemOverride = itemOverride !== null;
              const effectiveMarginPct = hasItemOverride ? itemOverride.overrideMargin : catMarginPct;
              const base = parseFloat(formData.basePrice);
              const mrp = formData.mrp ? parseFloat(formData.mrp) : 0;
              let sellingPrice = Math.ceil(Math.round(base * (1 + effectiveMarginPct / 100) * 100) / 100);
              const skipMrpCap = itemOverride?.skipMrpCap || false;
              let capped = false;
              if (mrp > 0 && !skipMrpCap && sellingPrice > Math.ceil(mrp * 0.95)) {
                sellingPrice = Math.ceil(mrp * 0.95);
                capped = true;
              }
              return (
                <div className={`col-span-2 rounded-lg p-3 border ${hasItemOverride ? 'bg-amber-50 border-amber-200' : 'bg-blue-50 border-blue-200'}`}>
                  <p className={`text-sm font-medium ${hasItemOverride ? 'text-amber-800' : 'text-blue-800'}`}>
                    Selling Price ({hasItemOverride ? `${effectiveMarginPct}% item override` : `${effectiveMarginPct}% category margin`}): <span className="text-lg font-bold">₹{sellingPrice.toLocaleString('en-IN')}</span>
                  </p>
                  {capped && (
                    <p className="text-xs text-red-600 mt-1">Capped at 95% of MRP (₹{mrp})</p>
                  )}
                  {effectiveMarginPct === 0 && !hasItemOverride && (
                    <p className="text-xs text-blue-600 mt-1">No category margin configured — selling price equals base price.</p>
                  )}
                  {hasItemOverride && (
                    <p className="text-xs text-amber-600 mt-1">Item-level margin override active (category default: {catMarginPct}%)</p>
                  )}
                </div>
              );
            })()}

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

            <div className="col-span-2 flex items-center gap-6">
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="isActive"
                  checked={formData.isActive}
                  onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                  className="h-4 w-4 text-primary-600 rounded"
                />
                <label htmlFor="isActive" className="ml-2 text-sm text-gray-900">
                  Active
                  <span className="ml-1 text-xs text-gray-500">(visible on site)</span>
                </label>
              </div>
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="inStock"
                  checked={formData.inStock}
                  onChange={(e) => setFormData({ ...formData, inStock: e.target.checked })}
                  className="h-4 w-4 text-primary-600 rounded"
                />
                <label htmlFor="inStock" className="ml-2 text-sm text-gray-900">
                  In Stock
                  <span className="ml-1 text-xs text-gray-500">(available to order)</span>
                </label>
              </div>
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
              
              {/* New Images Preview with Upload Status */}
              {imageUploads.length > 0 && (
                <div className="grid grid-cols-5 gap-3 mb-3">
                  {imageUploads.map((upload, index) => (
                    <div key={index} className="relative group">
                      <img
                        src={upload.previewUrl}
                        alt={`Preview ${index + 1}`}
                        className={`w-full h-24 object-cover rounded-lg border-2 ${
                          upload.status === 'ready' ? 'border-green-400' :
                          upload.status === 'failed' ? 'border-red-400' :
                          upload.status === 'pending' ? 'border-blue-300' : 'border-blue-400'
                        }`}
                      />
                      <span className={`absolute bottom-1 left-1 text-white text-xs px-2 py-0.5 rounded flex items-center gap-1 ${
                        upload.status === 'ready' ? 'bg-green-600' :
                        upload.status === 'failed' ? 'bg-red-600' :
                        upload.status === 'pending' ? 'bg-blue-600' : 'bg-blue-700'
                      }`}>
                        {upload.status === 'pending' && 'New'}
                        {upload.status === 'getting-url' && <><Loader2 className="h-3 w-3 animate-spin" /> Preparing</>}
                        {upload.status === 'uploading' && <><Loader2 className="h-3 w-3 animate-spin" /> Uploading</>}
                        {upload.status === 'confirming' && <><Loader2 className="h-3 w-3 animate-spin" /> Confirming</>}
                        {upload.status === 'ready' && <><CheckCircle2 className="h-3 w-3" /> Done</>}
                        {upload.status === 'failed' && <><AlertCircle className="h-3 w-3" /> Failed</>}
                      </span>
                      {(upload.status === 'pending' || upload.status === 'failed') && (
                        <button type="button" onClick={() => removeImageUpload(index)}
                          className="absolute top-1 right-1 bg-red-500 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                          <X className="h-3 w-3" />
                        </button>
                      )}
                      {upload.error && (
                        <span className="absolute -bottom-5 left-0 right-0 text-[10px] text-red-600 truncate" title={upload.error}>
                          {upload.error}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
              
              {/* Upload Button */}
              {(images.length + imageUploads.length) < 5 && (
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
                      Click to upload images ({images.length + imageUploads.length}/5)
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
