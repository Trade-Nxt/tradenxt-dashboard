import { useEffect, useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Search, Edit, Trash2, Upload, Image, Users, Tag, Package, AlertTriangle } from 'lucide-react'
import { toast } from 'sonner'
import { productsApi, categoriesApi, api } from '@/services/api'
import ProductClientAssignModal from '@/components/ProductClientAssignModal'

interface Product {
  _id: string
  name: string
  sku: string
  brand?: string
  categoryId?: { _id: string; level1MainCategory?: string; level2SubCategory?: string }
  pricing: { basePrice: number; mrp?: number; gstRate?: number; hsnCode?: string }
  inventory: { unit: string; packLabel?: string; packSize?: number; packUom?: string; inStock?: boolean; minOrderQty?: number }
  isActive: boolean
}

function getSellingPrice(
  product: Product,
  categoryMargins: Record<string, number>,
  itemOverrides: Record<string, number>
): { price: number; marginPct: number; isOverride: boolean } {
  const base = product.pricing?.basePrice || 0
  const mrp = product.pricing?.mrp || 0
  const level1 = product.categoryId?.level1MainCategory || ''
  const catMarginPct = categoryMargins[level1.toLowerCase()] || 0
  const itemOverridePct = itemOverrides[product._id]
  const isOverride = itemOverridePct !== undefined
  const marginPct = isOverride ? itemOverridePct : catMarginPct
  let selling = Math.ceil(Math.round(base * (1 + marginPct / 100) * 100) / 100)
  if (mrp > 0 && selling > Math.ceil(Math.round(mrp * 0.95 * 100) / 100))
    selling = Math.ceil(Math.round(mrp * 0.95 * 100) / 100)
  return { price: selling, marginPct, isOverride }
}

export default function ProductsPage() {
  const navigate = useNavigate()
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [pages, setPages] = useState(0)
  const [deleteProductId, setDeleteProductId] = useState<string | null>(null)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [showBulkDeleteConfirm, setShowBulkDeleteConfirm] = useState(false)
  const [bulkDeleting, setBulkDeleting] = useState(false)
  const [categoryMargins, setCategoryMargins] = useState<Record<string, number>>({})
  const [itemOverrides, setItemOverrides] = useState<Record<string, number>>({})
  const [categories, setCategories] = useState<{ _id: string; label: string }[]>([])
  const [assignModalProduct, setAssignModalProduct] = useState<{ id: string; name: string } | null>(null)
  const [clientCounts, setClientCounts] = useState<Record<string, number>>({})
  const searchDebounce = useRef<ReturnType<typeof setTimeout> | null>(null)

  const allSelected = products.length > 0 && products.every(p => selectedIds.has(p._id))
  const someSelected = selectedIds.size > 0

  const toggleSelectAll = () => setSelectedIds(allSelected ? new Set() : new Set(products.map(p => p._id)))

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const handleBulkDelete = async () => {
    try {
      setBulkDeleting(true)
      await Promise.all([...selectedIds].map(id => productsApi.delete(id)))
      toast.success(`${selectedIds.size} product${selectedIds.size > 1 ? 's' : ''} deleted`)
      setProducts(prev => prev.filter(p => !selectedIds.has(p._id)))
      setTotal(prev => prev - selectedIds.size)
      setSelectedIds(new Set())
      setShowBulkDeleteConfirm(false)
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to delete products')
    } finally {
      setBulkDeleting(false)
    }
  }

  const handleDelete = async (productId: string) => {
    try {
      await productsApi.delete(productId)
      toast.success('Product deleted')
      setDeleteProductId(null)
      setProducts(prev => prev.filter(p => p._id !== productId))
      setTotal(prev => prev - 1)
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to delete product')
    }
  }

  const fetchProducts = async (overrides?: { page?: number; search?: string; category?: string }) => {
    const p = overrides?.page ?? page
    const s = overrides?.search ?? search
    const c = overrides?.category ?? category
    try {
      setLoading(true)
      const response = await productsApi.getAll({ page: p, limit: 20, search: s || undefined, categoryId: c || undefined })
      const prods = response.data.products || []
      setProducts(prods)
      setTotal(response.data.pagination?.total || 0)
      setPages(response.data.pagination?.pages || 0)

      if (prods.length) {
        const ids = prods.map((p: Product) => p._id)
        productsApi.getClientCounts(ids)
          .then(r => setClientCounts(r.data.counts || {}))
          .catch(() => {})
      } else {
        setClientCounts({})
      }
    } catch {
      toast.error('Failed to load products')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { setSelectedIds(new Set()); fetchProducts() }, [page, category])

  useEffect(() => {
    if (searchDebounce.current) clearTimeout(searchDebounce.current)
    searchDebounce.current = setTimeout(() => { setPage(1); fetchProducts({ page: 1 }) }, 300)
    return () => { if (searchDebounce.current) clearTimeout(searchDebounce.current) }
  }, [search])

  useEffect(() => {
    categoriesApi.getAll({ limit: 200 }).then(res => {
      const cats = res.data.categories || []
      const seen = new Set<string>()
      const list: { _id: string; label: string }[] = []
      cats.forEach((c: any) => {
        if (!seen.has(c._id)) {
          seen.add(c._id)
          list.push({ _id: c._id, label: c.level2SubCategory || c.level1MainCategory || c.name || c._id })
        }
      })
      list.sort((a, b) => a.label.localeCompare(b.label))
      setCategories(list)
    }).catch(() => {})

    api.get('/margins/category').then(res => {
      const map: Record<string, number> = {}
      ;(res.data.data || []).forEach((m: any) => { if (m.categoryName) map[m.categoryName.toLowerCase()] = m.marginDefault })
      setCategoryMargins(map)
    }).catch(() => {})

    api.get('/margins/item-override').then(res => {
      const map: Record<string, number> = {}
      ;(res.data.data || []).forEach((o: any) => { const pid = o.productId?._id || o.productId; if (pid) map[pid] = o.overrideMargin })
      setItemOverrides(map)
    }).catch(() => {})
  }, [])

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Products</h1>
          <p className="text-sm text-gray-500 mt-0.5">{total > 0 ? `${total} product${total !== 1 ? 's' : ''} total` : 'Manage product catalog and inventory'}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => navigate('/products/bulk-images')} className="btn-secondary flex items-center gap-2 text-sm">
            <Image className="h-4 w-4" />Bulk Images
          </button>
          <button onClick={() => navigate('/products/bulk-visibility')} className="btn-secondary flex items-center gap-2 text-sm">
            <Users className="h-4 w-4" />Bulk Visibility
          </button>
          <button onClick={() => navigate('/products/upload')} className="btn-secondary flex items-center gap-2 text-sm">
            <Upload className="h-4 w-4" />Bulk Upload
          </button>
          <button onClick={() => navigate('/products/create')} className="btn-primary flex items-center gap-2 text-sm">
            <Plus className="h-4 w-4" />Add Product
          </button>
        </div>
      </div>

      {/* Bulk action bar */}
      {someSelected && (
        <div className="flex items-center gap-4 px-4 py-2.5 bg-red-50 border border-red-200 rounded-lg">
          <span className="text-sm font-semibold text-red-700">{selectedIds.size} selected</span>
          <button onClick={() => setShowBulkDeleteConfirm(true)} className="flex items-center gap-1.5 px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-lg transition-colors">
            <Trash2 className="h-3.5 w-3.5" />Delete Selected
          </button>
          <button onClick={() => setSelectedIds(new Set())} className="text-sm text-red-600 hover:text-red-800">Clear</button>
        </div>
      )}

      {/* Search and filter */}
      <div className="flex gap-3">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search by name, SKU, or brand..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-xl bg-white text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 shadow-sm"
          />
        </div>
        <select
          value={category}
          onChange={e => { setCategory(e.target.value); setPage(1) }}
          className="border border-gray-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 min-w-[180px] bg-white shadow-sm"
        >
          <option value="">All Categories</option>
          {categories.map(c => <option key={c._id} value={c._id}>{c.label}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="px-4 py-3 text-left w-8">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleSelectAll}
                    className="rounded border-gray-300 text-primary-600 focus:ring-primary-500 h-4 w-4 cursor-pointer"
                  />
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Product</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">SKU</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Category</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">Base Price</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">Selling Price</th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase tracking-wider">GST</th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase tracking-wider">Unit</th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase tracking-wider">Stock</th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase tracking-wider">Clients</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={12} className="py-16 text-center">
                    <div className="flex justify-center">
                      <div className="animate-spin rounded-full h-7 w-7 border-b-2 border-primary-600" />
                    </div>
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-16 text-center">
                    <Package className="h-10 w-10 mx-auto text-gray-300 mb-2" />
                    <p className="text-sm text-gray-500">No products found</p>
                    {search && <p className="text-xs text-gray-400 mt-1">Try a different search term</p>}
                  </td>
                </tr>
              ) : products.map(product => {
                const { price: sellingPrice, marginPct, isOverride } = getSellingPrice(product, categoryMargins, itemOverrides)
                const basePrice = product.pricing?.basePrice || 0
                const clientCount = clientCounts[product._id] ?? 0
                const isSelected = selectedIds.has(product._id)

                return (
                  <tr
                    key={product._id}
                    className={`transition-colors ${isSelected ? 'bg-primary-50' : 'hover:bg-gray-50'}`}
                  >
                    {/* Checkbox */}
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelect(product._id)}
                        onClick={e => e.stopPropagation()}
                        className="rounded border-gray-300 text-primary-600 focus:ring-primary-500 h-4 w-4 cursor-pointer"
                      />
                    </td>

                    {/* Product name + brand */}
                    <td className="px-4 py-3 max-w-[220px]">
                      <p className="text-sm font-medium text-gray-900 truncate">{product.name}</p>
                      {product.brand && <p className="text-xs text-gray-400 truncate">{product.brand}</p>}
                    </td>

                    {/* SKU */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="text-xs font-mono text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded">{product.sku}</span>
                    </td>

                    {/* Category */}
                    <td className="px-4 py-3 max-w-[160px]">
                      <p className="text-xs text-gray-600 truncate">
                        {product.categoryId?.level2SubCategory || product.categoryId?.level1MainCategory || '—'}
                      </p>
                    </td>

                    {/* Base Price */}
                    <td className="px-4 py-3 whitespace-nowrap text-right">
                      <span className="text-sm text-gray-700">₹{basePrice.toFixed(2)}</span>
                    </td>

                    {/* Selling Price */}
                    <td className="px-4 py-3 whitespace-nowrap text-right">
                      {marginPct > 0 ? (
                        <div>
                          <span className={`text-sm font-semibold ${isOverride ? 'text-amber-600' : 'text-emerald-600'}`}>
                            ₹{sellingPrice}
                          </span>
                          <span className="text-xs text-gray-400 ml-1">
                            +{marginPct}%{isOverride && <AlertTriangle className="inline h-3 w-3 ml-0.5 text-amber-500" />}
                          </span>
                        </div>
                      ) : (
                        <span className="text-sm text-gray-500">₹{basePrice}</span>
                      )}
                    </td>

                    {/* GST */}
                    <td className="px-4 py-3 whitespace-nowrap text-center">
                      <span className="text-xs text-gray-600">{product.pricing?.gstRate != null ? `${product.pricing.gstRate}%` : '—'}</span>
                    </td>

                    {/* Unit */}
                    <td className="px-4 py-3 whitespace-nowrap text-center">
                      <span className="text-xs text-gray-600">{product.inventory?.unit || '—'}</span>
                    </td>

                    {/* Status */}
                    <td className="px-4 py-3 whitespace-nowrap text-center">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                        product.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-500'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${product.isActive ? 'bg-emerald-500' : 'bg-gray-400'}`} />
                        {product.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>

                    {/* Stock */}
                    <td className="px-4 py-3 whitespace-nowrap text-center">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                        product.inventory?.inStock !== false ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-600'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${product.inventory?.inStock !== false ? 'bg-emerald-500' : 'bg-red-500'}`} />
                        {product.inventory?.inStock !== false ? 'In Stock' : 'Out'}
                      </span>
                    </td>

                    {/* Clients */}
                    <td className="px-4 py-3 whitespace-nowrap text-center">
                      <button
                        onClick={() => setAssignModalProduct({ id: product._id, name: product.name })}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium transition-colors ${
                          clientCount > 0
                            ? 'bg-primary-100 text-primary-700 hover:bg-primary-200'
                            : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                        }`}
                      >
                        <Users className="h-3 w-3" />{clientCount}
                      </button>
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-3 whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => navigate(`/products/edit/${product._id}`)}
                          className="p-1.5 rounded-lg text-gray-400 hover:bg-primary-50 hover:text-primary-600 transition-colors"
                          title="Edit"
                        >
                          <Edit className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => setDeleteProductId(product._id)}
                          className="p-1.5 rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-500 transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pages > 1 && (
          <div className="px-4 py-3 border-t border-gray-200 flex items-center justify-between">
            <p className="text-sm text-gray-500">Showing {((page - 1) * 20) + 1}–{Math.min(page * 20, total)} of {total}</p>
            <div className="flex gap-2">
              <button onClick={() => setPage(p => p - 1)} disabled={page === 1} className="btn-secondary text-sm disabled:opacity-40">Previous</button>
              <button onClick={() => setPage(p => p + 1)} disabled={page === pages} className="btn-secondary text-sm disabled:opacity-40">Next</button>
            </div>
          </div>
        )}
      </div>

      {/* Bulk Delete Modal */}
      {showBulkDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-xl">
            <h2 className="text-lg font-bold mb-2 text-gray-900">Delete {selectedIds.size} Product{selectedIds.size > 1 ? 's' : ''}</h2>
            <p className="text-sm text-gray-600 mb-6">This action cannot be undone.</p>
            <div className="flex gap-3">
              <button onClick={() => setShowBulkDeleteConfirm(false)} className="btn-secondary flex-1" disabled={bulkDeleting}>Cancel</button>
              <button onClick={handleBulkDelete} disabled={bulkDeleting} className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg flex-1 disabled:opacity-50 font-medium">
                {bulkDeleting ? 'Deleting...' : `Delete ${selectedIds.size}`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Modal */}
      {deleteProductId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-xl">
            <h2 className="text-lg font-bold mb-2 text-gray-900">Delete Product</h2>
            <p className="text-sm text-gray-600 mb-6">Are you sure you want to delete this product? This action cannot be undone.</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteProductId(null)} className="btn-secondary flex-1">Cancel</button>
              <button onClick={() => handleDelete(deleteProductId)} className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg flex-1 font-medium">Delete</button>
            </div>
          </div>
        </div>
      )}

      {/* Assign Clients Modal */}
      {assignModalProduct && (
        <ProductClientAssignModal
          productId={assignModalProduct.id}
          productName={assignModalProduct.name}
          onClose={() => setAssignModalProduct(null)}
          onSaved={(productId, count) => setClientCounts(prev => ({ ...prev, [productId]: count }))}
        />
      )}
    </div>
  )
}
