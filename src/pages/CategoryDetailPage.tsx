import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Edit, Calendar, Hash, Tag, Layers } from 'lucide-react'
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
  updatedAt: string
}

export default function CategoryDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { notify, NotificationBanner } = useNotification()
  const [category, setCategory] = useState<Category | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (id) {
      fetchCategory(id)
    }
  }, [id])

  const fetchCategory = async (categoryId: string) => {
    try {
      setLoading(true)
      const response = await categoriesApi.getById(categoryId)
      setCategory(response.data)
    } catch (error) {
      console.error('Failed to fetch category:', error)
      notify.error('Failed to load category details')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  if (!category) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">Category not found</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {NotificationBanner}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/categories')}
            className="p-2 hover:bg-gray-100 rounded-lg"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Category Details</h1>
            <p className="text-gray-600">{category.fullPath}</p>
          </div>
        </div>
        <button
          onClick={() => navigate(`/categories/edit/${category._id}`)}
          className="btn-primary flex items-center gap-2"
        >
          <Edit className="h-4 w-4" />
          Edit Category
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Basic Information</h2>
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Hash className="h-5 w-5 text-gray-400" />
              <div>
                <p className="text-sm text-gray-500">Category ID</p>
                <p className="font-medium">{category.categoryId}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Tag className="h-5 w-5 text-gray-400" />
              <div>
                <p className="text-sm text-gray-500">HSN Code</p>
                <p className="font-mono font-medium">{category.hsnCode}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Layers className="h-5 w-5 text-gray-400" />
              <div>
                <p className="text-sm text-gray-500">Status</p>
                <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                  category.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                }`}>
                  {category.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="card p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Category Hierarchy</h2>
          <div className="space-y-4">
            <div>
              <p className="text-sm text-gray-500">Level 1 - Main Category</p>
              <p className="font-medium">{category.level1MainCategory}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Level 2 - Sub Category</p>
              <p className="font-medium">{category.level2SubCategory}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Level 3 - Product Type</p>
              <p className="font-medium">{category.level3ProductType}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Full Path</p>
              <p className="font-medium text-primary-600">{category.fullPath}</p>
            </div>
          </div>
        </div>

        <div className="card p-6 lg:col-span-2">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Timestamps</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center gap-3">
              <Calendar className="h-5 w-5 text-gray-400" />
              <div>
                <p className="text-sm text-gray-500">Created At</p>
                <p className="font-medium">{new Date(category.createdAt).toLocaleString()}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Calendar className="h-5 w-5 text-gray-400" />
              <div>
                <p className="text-sm text-gray-500">Updated At</p>
                <p className="font-medium">{new Date(category.updatedAt).toLocaleString()}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}