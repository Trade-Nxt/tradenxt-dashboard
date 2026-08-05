import { useEffect, useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Search, Edit, Trash2, Upload, Image } from 'lucide-react'
import { toast } from 'sonner'
import { productsApi, categoriesApi, api } from '@/services/api'

interface Product {
  _id: string
  name: string
  sku: string
  brand?: string
  description?: string
  categoryId?: { _id: string; name?: string; level1MainCategory?: string; level2SubCategory?: string }
  pricing: { basePrice: number; mrp?: number }
  inventory: { unit: string; packLabel?: string; packSize?: number; inStock?: boolean }
  isActive: boolean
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
  const searchDebounce = useRef<ReturnType<typeof setTimeout> | null>(null)

  const allSelected = products.length > 0 && products.every(p => selectedIds.has(p._id))
  const someSelected = selectedIds.size > 0

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(products.map(p => p._id)))
    }
  }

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
      toast.success(`${selectedIds.size} product${selectedIds.size > 1 ? 's' : ''} deleted successfully`)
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
      toast.success('Product deleted successfully')
      setDeleteProductId(null)
      setProducts(prev => prev.filter(p => p._id !== productId))
      setTotal(prev => prev - 1)
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to delete product')
    }
  }

  const fetchProducts = async () => {
    try {
      setLoading(true)
      const response = await productsApi.getAll({
        page,
        limit: 10,
        search: search || undefined,
        categoryId: category || undefined
      })
      setProducts(response.data.products || [])
      setTotal(response.data.pagination?.total || 0)
      setPages(response.data.pagination?.pages || 0)
    } catch (error) {
      console.error('Failed to fetch products:', error)
      toast.error('Failed to load products')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    setSelectedIds(new Set())
    fetchProducts()
  }, [page, category])

  useEffect(() => {
    if (searchDebounce.current) clearTimeout(searchDebounce.current)
    searchDebounce.current = setTimeout(() => {
      setPage(1)
      fetchProducts()
    }, 300)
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
      const margins = res.data.data || []
      const map: Record<string, number> = {}
      margins.forEach((m: any) => {
        if (m.categoryName) map[m.categoryName.toLowerCase()] = m.marginDefault
      })
      setCategoryMargins(map)
    }).catch(() => {})

    api.get('/margins/item-override').then(res => {
      const overrides = res.data.data || []
      const map: Record<string, number> = {}
      overrides.forEach((o: any) => {
        const pid = o.productId?._id || o.productId
        if (pid) map[pid] = o.overrideMargin
      })
      setItemOverrides(map)
    }).catch(() => {})
  }, [])

  const handleCategoryChange = (val: string) => {
    setCategory(val)
    setPage(1)
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Products</h1>
          <p className="text-gray-600">Manage product catalog and inventory</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => navigate('/products/bulk-images')} className="btn-secondary flex items-center gap-2">
            <Image className="h-4 w-4" />
            Bulk Images
          </button>
          <button onClick={() => navigate('/products/upload')} className="btn-secondary flex items-center gap-2">
            <Upload className="h-4 w-4" />
            Bulk Upload
          </button>
          <button onClick={() => navigate('/products/create')} className="btn-primary flex items-center gap-2">
            <Plus className="h-4 w-4" />
            Add Product
          </button>
        </div>
      </div>

      {/* Bulk action bar */}
      {someSelected && (
        <div className="flex items-center justify-between bg-red-50 border border-red-200 rounded-lg px-4 py-3">
          <span className="text-sm font-medium text-red-700">
            {selectedIds.size} product{selectedIds.size > 1 ? 's' : ''} selected
          </span>
          <div className="flex gap-2">
            <button onClick={() => setSelectedIds(new Set())} className="btn-secondary text-sm">Clear</button>
            <button
              onClick={() => setShowBulkDeleteConfirm(true)}
              className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm font-medium"
            >
              <Trash2 className="h-4 w-4" />
              Delete Selected ({selectedIds.size})
            </button>
          </div>
        </div>
      )}

      {/* Search and Filters */}
      <div className="card p-4">
        <div className="flex gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search by name, SKU, or brand..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              />
            </div>
          </div>
          <select
            value={category}
            onChange={(e) => handleCategoryChange(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 min-w-[180px]"
          >
            <option value="">All Categories</option>
            {categories.map(c => (
              <option key={c._id} value={c._id}>{c.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Products Table */}
      <div className="card">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleSelectAll}
                    className="rounded border-gray-300 text-primary-600 focus:ring-primary-500 h-4 w-4"
                  />
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Product</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  SKU
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Category
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Base Price
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Selling Price
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Stock
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={9} className="px-6 py-4 text-center">
                    <div className="flex justify-center">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-600"></div>
                    </div>
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-6 py-4 text-center text-gray-500">
                    No products found
                  </td>
                </tr>
              ) : (
                products.map((product) => (
                  <tr key={product._id} className="hover:bg-gray-50">
                    <td className="px-4 py-4">
                      <input
                        type="checkbox"
                        checked={selectedIds.has(product._id)}
                        onChange={() => toggleSelect(product._id)}
                        onClick={e => e.stopPropagation()}
                        className="rounded border-gray-300 text-primary-600 focus:ring-primary-500 h-4 w-4"
                      />
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-gray-900">{product.name}</div>
                      <div className="text-xs text-gray-500">{product.brand}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {product.sku}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {product.categoryId?.level2SubCategory || product.categoryId?.level1MainCategory || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      ₹{product.pricing?.basePrice?.toFixed(2)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {(() => {
                        const base = product.pricing?.basePrice || 0;
                        const mrp = product.pricing?.mrp || 0;
                        const level1 = product.categoryId?.level1MainCategory || '';
                        const catMarginPct = categoryMargins[level1.toLowerCase()] || 0;
                        const itemOverridePct = itemOverrides[product._id];
                        const marginPct = itemOverridePct !== undefined ? itemOverridePct : catMarginPct;
                        let selling = Math.ceil(Math.round(base * (1 + marginPct / 100) * 100) / 100);
                        if (mrp > 0 && selling > Math.ceil(Math.round(mrp * 0.95 * 100) / 100)) {
                          selling = Math.ceil(Math.round(mrp * 0.95 * 100) / 100);
                        }
                        const isOverride = itemOverridePct !== undefined;
                        return marginPct > 0
                          ? <span className={`font-medium ${isOverride ? 'text-amber-700' : 'text-green-700'}`}>₹{selling} <span className="text-xs text-gray-400">({marginPct}%{isOverride ? ' ⚠' : ''})</span></span>
                          : <span className="text-gray-500">₹{base}</span>;
                      })()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        product.isActive 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-gray-100 text-gray-600'
                      }`}>
                        {product.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        product.inventory?.inStock !== false
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-red-100 text-red-700'
                      }`}>
                        {product.inventory?.inStock !== false ? 'In Stock' : 'Out of Stock'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex justify-end gap-2">
                        <button 
                          onClick={() => navigate(`/products/edit/${product._id}`)}
                          className="text-primary-600 hover:text-primary-900"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button 
                          onClick={() => setDeleteProductId(product._id)}
                          className="text-red-600 hover:text-red-900"
                          title="Delete Product"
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

        {/* Pagination */}
        {pages > 1 && (
          <div className="px-6 py-3 border-t border-gray-200 flex items-center justify-between">
            <div className="text-sm text-gray-700">
              Showing {((page - 1) * 10) + 1} to {Math.min(page * 10, total)} of {total} results
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setPage(page - 1)}
                disabled={page === 1}
                className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <button
                onClick={() => setPage(page + 1)}
                disabled={page === pages}
                className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bulk Delete Confirmation Modal */}
      {showBulkDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md shadow-xl">
            <h2 className="text-xl font-bold mb-2 text-gray-900">Delete {selectedIds.size} Product{selectedIds.size > 1 ? 's' : ''}</h2>
            <p className="text-gray-600 mb-6">
              Are you sure you want to delete {selectedIds.size} selected product{selectedIds.size > 1 ? 's' : ''}? This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setShowBulkDeleteConfirm(false)} className="btn-secondary flex-1" disabled={bulkDeleting}>Cancel</button>
              <button onClick={handleBulkDelete} disabled={bulkDeleting} className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg flex-1 disabled:opacity-50">
                {bulkDeleting ? 'Deleting...' : `Delete ${selectedIds.size}`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteProductId && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-xl font-bold mb-4 text-gray-900">Delete Product</h2>
            <p className="text-gray-600 mb-6">
              Are you sure you want to delete this product? This action cannot be undone.
            </p>
            <div className="flex gap-4">
              <button 
                onClick={() => setDeleteProductId(null)}
                className="btn-secondary flex-1"
              >
                Cancel
              </button>
              <button 
                onClick={() => handleDelete(deleteProductId)}
                className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg flex-1"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}