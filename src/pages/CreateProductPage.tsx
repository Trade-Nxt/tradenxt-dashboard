import { useState, useEffect, useRef } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Upload, X, Image as ImageIcon, Loader2, CheckCircle2, AlertCircle, RotateCcw, Users, Building2, GitBranch, Search } from 'lucide-react'
import { toast } from 'sonner'
import { categoriesApi, productsApi, api } from '@/services/api'
import axios from 'axios'

type ImageUploadStatus = 'pending' | 'getting-url' | 'uploading' | 'confirming' | 'ready' | 'processing' | 'failed'

interface ImageUploadState {
  file: File
  status: ImageUploadStatus
  error?: string
  productImageId?: string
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

  // Client visibility state
  interface ClientEntry { _id: string; companyName: string; customerCode: string; customerType: string; parentCustomerId?: string | null; branchName?: string; isAssigned: boolean }
  const [clients, setClients] = useState<ClientEntry[]>([])
  const [clientSelected, setClientSelected] = useState<Set<string>>(new Set())
  const [clientSearch, setClientSearch] = useState('')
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
    fetchAllClients()
    if (isEdit) {
      fetchProduct()
      fetchItemOverride()
      fetchClients()
    }
  }, [id])

  // Revoke preview object URLs on unmount
  const imageUploadsRef = useRef(imageUploads)
  imageUploadsRef.current = imageUploads
  useEffect(() => {
    return () => {
      imageUploadsRef.current.forEach(u => {
        if (u.previewUrl) URL.revokeObjectURL(u.previewUrl)
      })
    }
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

  const fetchClients = async () => {
    try {
      const r = await productsApi.getClients(id!)
      const data: ClientEntry[] = r.data.clients || []
      setClients(data)
      setClientSelected(new Set(data.filter(c => c.isAssigned).map(c => c._id)))
    } catch { /* non-critical */ }
  }

  const fetchAllClients = async () => {
    try {
      const r = await api.get('/customers', { params: { limit: 500 } })
      const raw = r.data.customers || []
      const data: ClientEntry[] = raw.map((c: any) => ({
        _id: c._id,
        companyName: c.companyName,
        customerCode: c.customerCode,
        customerType: c.customerType,
        parentCustomerId: typeof c.parentCustomerId === 'object' ? c.parentCustomerId?._id : c.parentCustomerId,
        branchName: c.branchName,
        isAssigned: false
      }))
      // Only set if not in edit mode (edit mode uses fetchClients which has assignment data)
      if (!isEdit) setClients(data)
    } catch { /* non-critical */ }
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
        // Save client visibility changes
        const originalAssigned = new Set(clients.filter(c => c.isAssigned).map(c => c._id))
        const toAssign = [...clientSelected].filter(cid => !originalAssigned.has(cid))
        const toUnassign = [...originalAssigned].filter(cid => !clientSelected.has(cid))
        await Promise.all([
          toAssign.length ? productsApi.assignClients(id!, toAssign) : Promise.resolve(),
          toUnassign.length ? productsApi.unassignClients(id!, toUnassign) : Promise.resolve()
        ])
        toast.success('Product updated')
      } else {
        const response = await productsApi.create(payload)
        productId = response.data.product._id
        if (!productId) {
          toast.error('Product created but failed to get product ID — images were not uploaded')
          navigate('/products')
          return
        }
        // Assign selected clients
        if (clientSelected.size > 0) {
          await productsApi.assignClients(productId, [...clientSelected])
        }
        toast.success('Product created')
      }
      
      // Upload images if any
      if (imageUploads.filter(u => u.status === 'pending').length > 0 && productId) {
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
    const totalImages = images.length + imageUploads.length + files.length
    
    if (totalImages > 5) {
      toast.error('Maximum 5 images allowed')
      return
    }

    // Validate file types and sizes
    for (const file of files) {
      if (!['image/jpeg', 'image/png', 'image/jpg'].includes(file.type)) {
        toast.error(`${file.name}: Only JPEG and PNG images are allowed.`)
        return
      }
      if (file.size > 10 * 1024 * 1024) {
        toast.error(`${file.name}: File exceeds 10MB limit.`)
        return
      }
    }
    
    const newUploads: ImageUploadState[] = files.map(file => ({
      file,
      status: 'pending',
      previewUrl: URL.createObjectURL(file)
    }))
    setImageUploads(prev => [...prev, ...newUploads])
    setFileInputKey(prev => prev + 1)
  }

  const removeImageUpload = (index: number) => {
    setImageUploads(prev => {
      const removed = prev[index]
      if (removed?.previewUrl) URL.revokeObjectURL(removed.previewUrl)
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

  const uploadSingleImage = async (file: File, productId: string, uploadIndex: number, categoryId: string) => {
    const updateStatus = (status: ImageUploadStatus, extra?: Partial<ImageUploadState>) => {
      setImageUploads(prev => prev.map((u, i) => i === uploadIndex ? { ...u, status, ...extra } : u))
    }

    try {
      // Step 1: Get presigned URL
      updateStatus('getting-url')
      const urlRes = await api.post('/images/upload-url', {
        productId,
        categoryId,
        fileName: file.name,
        contentType: file.type
      })
      const { uploadUrl, key: imagePrefix, imageUrls } = urlRes.data

      // Step 2: PUT file directly to S3
      updateStatus('uploading')
      await axios.put(uploadUrl, file, {
        headers: { 'Content-Type': file.type }
      })

      // Step 3: Confirm upload
      updateStatus('confirming')
      const confirmRes = await api.post('/images/confirm', {
        productId,
        imagePrefix,
        imageUrls,
        isPrimary: uploadIndex === 0
      })

      if (confirmRes.status === 202) {
        // Processing — image not ready yet
        updateStatus('processing', { productImageId: confirmRes.data.productImageId })
        return { success: false, processing: true }
      }

      updateStatus('ready')
      return { success: true, image: confirmRes.data.image || { url: confirmRes.data.url, alt: file.name, isPrimary: uploadIndex === 0 } }
    } catch (error: any) {
      const errMsg = error.response?.data?.error || error.message || 'Upload failed'
      updateStatus('failed', { error: errMsg })
      return { success: false, processing: false }
    }
  }

  const retryConfirm = async (uploadIndex: number) => {
    const upload = imageUploads[uploadIndex]
    if (!upload?.productImageId) return

    const updateStatus = (status: ImageUploadStatus, extra?: Partial<ImageUploadState>) => {
      setImageUploads(prev => prev.map((u, i) => i === uploadIndex ? { ...u, status, ...extra } : u))
    }

    try {
      updateStatus('confirming')
      const res = await api.post('/images/retry-confirm', {
        productImageId: upload.productImageId
      })

      if (res.status === 202) {
        updateStatus('processing')
      } else {
        updateStatus('ready')
        // Add to existing images display
        if (res.data.image) {
          setImages(prev => [...prev, res.data.image])
        }
      }
    } catch (error: any) {
      updateStatus('failed', { error: error.response?.data?.error || 'Retry failed' })
    }
  }

  const handleImageUpload = async (productId: string) => {
    const pendingUploads = imageUploads.filter(u => u.status === 'pending')
    if (pendingUploads.length === 0) return
    
    try {
      setUploadingImages(true)
      const results = await Promise.all(
        imageUploads.map((upload, index) => {
          if (upload.status !== 'pending') return Promise.resolve(null)
          return uploadSingleImage(upload.file, productId, index, formData.categoryId)
        })
      )

      const succeeded = results.filter(r => r?.success).length
      const processing = results.filter(r => r && !r.success && r.processing).length
      const failed = results.filter(r => r && !r.success && !r.processing).length

      if (succeeded > 0) toast.success(`${succeeded} image(s) uploaded successfully`)
      if (processing > 0) toast.info(`${processing} image(s) still processing — use retry button`)
      if (failed > 0) toast.error(`${failed} image(s) failed to upload`)

      // Add successfully confirmed images to the display
      const newImages = results.filter(r => r?.success && r.image).map(r => r!.image)
      if (newImages.length > 0) {
        setImages(prev => [...prev, ...newImages])
      }

      // Remove completed uploads from the queue
      setImageUploads(prev => prev.filter(u => u.status !== 'ready'))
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
                          upload.status === 'processing' ? 'border-amber-400' :
                          upload.status === 'pending' ? 'border-blue-300' :
                          'border-blue-400'
                        }`}
                      />
                      {/* Status indicator */}
                      <span className={`absolute bottom-1 left-1 text-white text-xs px-2 py-0.5 rounded flex items-center gap-1 ${
                        upload.status === 'ready' ? 'bg-green-600' :
                        upload.status === 'failed' ? 'bg-red-600' :
                        upload.status === 'processing' ? 'bg-amber-600' :
                        upload.status === 'pending' ? 'bg-blue-600' :
                        'bg-blue-700'
                      }`}>
                        {upload.status === 'pending' && 'New'}
                        {upload.status === 'getting-url' && <><Loader2 className="h-3 w-3 animate-spin" /> Preparing</>}
                        {upload.status === 'uploading' && <><Loader2 className="h-3 w-3 animate-spin" /> Uploading</>}
                        {upload.status === 'confirming' && <><Loader2 className="h-3 w-3 animate-spin" /> Confirming</>}
                        {upload.status === 'ready' && <><CheckCircle2 className="h-3 w-3" /> Done</>}
                        {upload.status === 'processing' && <><AlertCircle className="h-3 w-3" /> Processing</>}
                        {upload.status === 'failed' && <><AlertCircle className="h-3 w-3" /> Failed</>}
                      </span>
                      {/* Retry button for processing/failed */}
                      {(upload.status === 'processing' || upload.status === 'failed') && upload.productImageId && (
                        <button
                          type="button"
                          onClick={() => retryConfirm(index)}
                          className="absolute top-1 left-1 bg-amber-500 text-white p-1 rounded-full"
                          title="Retry confirmation"
                        >
                          <RotateCcw className="h-3 w-3" />
                        </button>
                      )}
                      {/* Remove button (only for pending or failed without productImageId) */}
                      {(upload.status === 'pending' || (upload.status === 'failed' && !upload.productImageId)) && (
                        <button
                          type="button"
                          onClick={() => removeImageUpload(index)}
                          className="absolute top-1 right-1 bg-red-500 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                      {/* Error tooltip */}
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

          {/* Client Visibility — both create and edit */}
          {clients.length > 0 && (() => {
            const searchLower = clientSearch.toLowerCase()
            const mains = clients.filter(c => c.customerType !== 'branch')
            const branchMap = clients.reduce<Record<string, ClientEntry[]>>((acc, c) => {
              if (c.customerType !== 'branch' || !c.parentCustomerId) return acc
              const pid = c.parentCustomerId.toString()
              acc[pid] = [...(acc[pid] || []), c]
              return acc
            }, {})
            const filteredMains = mains.filter(m => {
              if (!clientSearch) return true
              const branches = branchMap[m._id] || []
              return (
                m.companyName.toLowerCase().includes(searchLower) ||
                m.customerCode?.toLowerCase().includes(searchLower) ||
                branches.some(b => b.companyName.toLowerCase().includes(searchLower) || b.branchName?.toLowerCase().includes(searchLower))
              )
            })
            const allIds = [
              ...filteredMains.map(m => m._id),
              ...filteredMains.flatMap(m => (branchMap[m._id] || []).map(b => b._id))
            ]
            const allChecked = allIds.length > 0 && allIds.every(cid => clientSelected.has(cid))
            const toggleAll = () => {
              setClientSelected(prev => {
                const next = new Set(prev)
                allIds.forEach(cid => allChecked ? next.delete(cid) : next.add(cid))
                return next
              })
            }
            const toggle = (cid: string) => {
              setClientSelected(prev => {
                const next = new Set(prev)
                next.has(cid) ? next.delete(cid) : next.add(cid)
                return next
              })
            }
            const toggleGroup = (ids: string[]) => {
              const allOn = ids.every(cid => clientSelected.has(cid))
              setClientSelected(prev => {
                const next = new Set(prev)
                ids.forEach(cid => allOn ? next.delete(cid) : next.add(cid))
                return next
              })
            }
            return (
              <div className="col-span-2 border border-gray-200 rounded-xl overflow-hidden">
                {/* Header */}
                <div className="flex items-center justify-between px-4 py-3 bg-gray-50 border-b border-gray-200">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-primary-600" />
                    <span className="text-sm font-semibold text-gray-800">Client Visibility</span>
                    <span className="text-xs text-gray-500 bg-white border border-gray-200 px-2 py-0.5 rounded-full">
                      {clientSelected.size} selected
                    </span>
                  </div>
                  <span className="text-xs text-gray-400">Saved with product</span>
                </div>

                {/* Search */}
                <div className="px-4 py-2.5 border-b border-gray-100">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Search clients or branches..."
                      value={clientSearch}
                      onChange={e => setClientSearch(e.target.value)}
                      className="w-full pl-8 pr-3 py-1.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                    />
                  </div>
                </div>

                {/* List */}
                <div className="max-h-64 overflow-y-auto divide-y divide-gray-50">
                  {/* Select all */}
                  <label className="flex items-center gap-3 px-4 py-2 hover:bg-gray-50 cursor-pointer bg-gray-50/50">
                    <input type="checkbox" checked={allChecked} onChange={toggleAll}
                      className="rounded border-gray-300 text-primary-600 focus:ring-primary-500 h-4 w-4" />
                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Select All</span>
                  </label>

                  {filteredMains.map(main => {
                    const branches = (branchMap[main._id] || []).filter(b =>
                      !clientSearch ||
                      b.companyName.toLowerCase().includes(searchLower) ||
                      b.branchName?.toLowerCase().includes(searchLower) ||
                      main.companyName.toLowerCase().includes(searchLower)
                    )
                    const groupIds = [main._id, ...branches.map(b => b._id)]
                    const groupAllChecked = groupIds.every(cid => clientSelected.has(cid))
                    return (
                      <div key={main._id}>
                        <div className="flex items-center gap-3 px-4 py-2 hover:bg-gray-50">
                          <input type="checkbox" checked={groupAllChecked} onChange={() => toggleGroup(groupIds)}
                            className="rounded border-gray-300 text-primary-600 focus:ring-primary-500 h-4 w-4 shrink-0 cursor-pointer" />
                          <Building2 className="h-3.5 w-3.5 text-blue-500 shrink-0" />
                          <span className="text-sm text-gray-800 flex-1 truncate">{main.companyName}</span>
                          <span className="text-xs px-1.5 py-0.5 bg-blue-100 text-blue-700 rounded-full shrink-0">HQ</span>
                          <span className="text-xs font-mono text-gray-400 shrink-0">{main.customerCode}</span>
                          {/* Individual HQ toggle */}
                          <input type="checkbox" checked={clientSelected.has(main._id)} onChange={() => toggle(main._id)}
                            onClick={e => e.stopPropagation()}
                            className="rounded border-gray-300 text-primary-600 focus:ring-primary-500 h-4 w-4 shrink-0 cursor-pointer" />
                        </div>
                        {branches.map(branch => (
                          <label key={branch._id} className="flex items-center gap-3 pl-10 pr-4 py-1.5 hover:bg-purple-50 cursor-pointer border-l-2 border-purple-100 ml-4">
                            <input type="checkbox" checked={clientSelected.has(branch._id)} onChange={() => toggle(branch._id)}
                              className="rounded border-gray-300 text-primary-600 focus:ring-primary-500 h-4 w-4 shrink-0" />
                            <GitBranch className="h-3 w-3 text-purple-400 shrink-0" />
                            <span className="text-xs text-gray-700 flex-1 truncate">{branch.branchName || branch.companyName}</span>
                            <span className="text-xs font-mono text-gray-400 shrink-0">{branch.customerCode}</span>
                          </label>
                        ))}
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })()}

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
