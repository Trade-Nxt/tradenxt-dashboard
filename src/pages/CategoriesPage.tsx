import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Search, Edit, Trash2, Filter, Eye, Upload } from 'lucide-react'
import { useNotification } from '@/hooks/useNotification'
import { categoriesApi } from '@/services/api'

interface Category {
  _id: string
  categoryId: string
  level1MainCategory: string
  level2SubCategory: string
  level3ProductType: string
  hsnCode: string
  isActive: boolean
  fullPath: string
  createdAt: string
}

export default function CategoriesPage() {
  const navigate = useNavigate()
  const { notify, NotificationBanner } = useNotification()
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [pages, setPages] = useState(0)
  const [deleteCategoryId, setDeleteCategoryId] = useState<string | null>(null)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [showBulkDeleteModal, setShowBulkDeleteModal] = useState(false)
  const [bulkDeleting, setBulkDeleting] = useState(false)

  const fetchCategories = async () => {
    try {
      setLoading(true)
      const response = await categoriesApi.getAll({
        page,
        limit: 50,
        search: search || undefined
      })
      setCategories(response.data.data?.categories || response.data.categories || [])
      setTotal(response.data.data?.pagination?.total || response.data.pagination?.total || 0)
      setPages(response.data.data?.pagination?.pages || response.data.pagination?.pages || 0)
    } catch (error) {
      console.error('Failed to fetch categories:', error)
      notify.error('Failed to load categories')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchCategories()
  }, [page, search])

  const handleDelete = async (categoryId: string) => {
    try {
      await categoriesApi.delete(categoryId)
      notify.success('Category deleted successfully')
      setDeleteCategoryId(null)
      fetchCategories()
    } catch (error: any) {
      notify.error(error.response?.data?.error || 'Failed to delete category')
    }
  }

  const handleBulkDelete = async () => {
    try {
      setBulkDeleting(true)
      const res = await categoriesApi.bulkDelete(Array.from(selectedIds))
      const { deletedCount, skipped } = res.data
      if (skipped?.length > 0) {
        notify.warning(`${deletedCount} deleted, ${skipped.length} skipped (have products)`)
      } else {
        notify.success(`${deletedCount} categories deleted successfully`)
      }
      setSelectedIds(new Set())
      setShowBulkDeleteModal(false)
      fetchCategories()
    } catch (error: any) {
      notify.error(error.response?.data?.error || 'Bulk delete failed')
    } finally {
      setBulkDeleting(false)
    }
  }

  
  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const toggleSelectAll = () => {
    if (selectedIds.size === categories.length) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(categories.map(c => c._id)))
    }
  }

  return (
    <div className="space-y-6">
      {NotificationBanner}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Categories</h1>
          <p className="text-gray-600">Manage hierarchical product categories</p>
        </div>
        <div className="flex gap-2">
          {selectedIds.size > 0 && (
            <button
              onClick={() => setShowBulkDeleteModal(true)}
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg flex items-center gap-2"
            >
              <Trash2 className="h-4 w-4" />
              Delete Selected ({selectedIds.size})
            </button>
          )}
          <button 
            onClick={() => navigate('/categories/upload')}
            className="btn-secondary flex items-center gap-2"
          >
            <Upload className="h-4 w-4" />
            Upload Excel
          </button>
          <button 
            onClick={() => navigate('/categories/create')}
            className="btn-primary flex items-center gap-2"
          >
            <Plus className="h-4 w-4" />
            Add Category
          </button>
        </div>
      </div>

      <div className="card p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            />
          </div>
          <button
            onClick={() => setSearch('')}
            className="btn-secondary flex items-center gap-2 justify-center"
          >
            <Filter className="h-4 w-4" />
            Clear Filters
          </button>
        </div>
      </div>

      <div className="card">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left">
                  <input
                    type="checkbox"
                    checked={categories.length > 0 && selectedIds.size === categories.length}
                    onChange={toggleSelectAll}
                    className="rounded border-gray-300"
                  />
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Category ID</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Full Path</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Main Category</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Sub Category</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Product Type</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">HSN Code</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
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
              ) : categories.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-6 py-4 text-center text-gray-500">No categories found</td>
                </tr>
              ) : (
                categories.map((category: any) => (
                  <tr key={category._id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={selectedIds.has(category._id)}
                        onChange={() => toggleSelect(category._id)}
                        className="rounded border-gray-300"
                      />
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900">{category.categoryId}</td>
                    <td className="px-4 py-3 text-sm text-gray-900">{category.fullPath}</td>
                    <td className="px-4 py-3 text-sm text-gray-900">{category.level1MainCategory}</td>
                    <td className="px-4 py-3 text-sm text-gray-900">{category.level2SubCategory}</td>
                    <td className="px-4 py-3 text-sm text-gray-900">{category.level3ProductType}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600 font-mono">{category.hsnCode}</td>
                    <td className="px-4 py-3 text-sm">
                      <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                        category.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}>
                        {category.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex justify-end gap-2">
                        <button 
                          onClick={() => navigate(`/categories/${category._id}`)}
                          className="text-blue-600 hover:text-blue-900"
                          title="View Category"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button 
                          onClick={() => navigate(`/categories/edit/${category._id}`)}
                          className="text-primary-600 hover:text-primary-900"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button 
                          onClick={() => setDeleteCategoryId(category._id)}
                          className="text-red-600 hover:text-red-900"
                          title="Delete Category"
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

        {pages > 1 && (
          <div className="px-6 py-3 border-t border-gray-200 flex items-center justify-between">
            <div className="text-sm text-gray-700">
              Showing {((page - 1) * 50) + 1} to {Math.min(page * 50, total)} of {total} results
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

      {deleteCategoryId && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-xl font-bold mb-4 text-gray-900">Delete Category</h2>
            <p className="text-gray-600 mb-6">
              Are you sure you want to delete this category? This action cannot be undone.
            </p>
            <div className="flex gap-4">
              <button onClick={() => setDeleteCategoryId(null)} className="btn-secondary flex-1">Cancel</button>
              <button onClick={() => handleDelete(deleteCategoryId)} className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg flex-1">Delete</button>
            </div>
          </div>
        </div>
      )}

      {showBulkDeleteModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-xl font-bold mb-4 text-gray-900">Bulk Delete Categories</h2>
            <p className="text-gray-600 mb-6">
              Are you sure you want to delete <span className="font-semibold">{selectedIds.size}</span> categories? Categories with associated products will be skipped. This action cannot be undone.
            </p>
            <div className="flex gap-4">
              <button onClick={() => setShowBulkDeleteModal(false)} className="btn-secondary flex-1" disabled={bulkDeleting}>Cancel</button>
              <button onClick={handleBulkDelete} disabled={bulkDeleting} className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg flex-1 disabled:opacity-50">
                {bulkDeleting ? 'Deleting...' : `Delete ${selectedIds.size} Categories`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}