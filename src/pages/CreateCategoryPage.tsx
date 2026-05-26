import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { useNotification } from '@/hooks/useNotification'
import { categoriesApi } from '@/services/api'

export default function CreateCategoryPage() {
  const navigate = useNavigate()
  const { id } = useParams()
  const isEdit = !!id

  const { notify, NotificationBanner } = useNotification()
  const [loading, setLoading] = useState(false)
  const [level1Options, setLevel1Options] = useState<string[]>([])
  const [level2Options, setLevel2Options] = useState<string[]>([])
  const [formData, setFormData] = useState({
    categoryId: '',
    level1MainCategory: '',
    level2SubCategory: '',
    level3ProductType: '',
    hsnCode: '',
    isActive: true
  })

  useEffect(() => {
    fetchLevel1Categories()
    if (isEdit) {
      fetchCategory()
    }
  }, [id])

  useEffect(() => {
    if (formData.level1MainCategory) {
      fetchLevel2Categories(formData.level1MainCategory)
    }
  }, [formData.level1MainCategory])

  const fetchLevel1Categories = async () => {
    try {
      const response = await categoriesApi.getLevel1()
      setLevel1Options(response.data.data.categories)
    } catch (error) {
      console.error('Failed to fetch level1 categories:', error)
    }
  }

  const fetchLevel2Categories = async (level1: string) => {
    try {
      const response = await categoriesApi.getLevel2(level1)
      setLevel2Options(response.data.data.categories)
    } catch (error) {
      console.error('Failed to fetch level2 categories:', error)
    }
  }

  const fetchCategory = async () => {
    try {
      const response = await categoriesApi.getById(id!)
      const cat = response.data
      setFormData({
        categoryId: cat.categoryId,
        level1MainCategory: cat.level1MainCategory,
        level2SubCategory: cat.level2SubCategory,
        level3ProductType: cat.level3ProductType,
        hsnCode: cat.hsnCode,
        isActive: cat.isActive
      })
    } catch (error) {
      notify.error('Failed to load category')
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!/^[A-Z]{2}-\d{4}$/.test(formData.categoryId)) {
      notify.error('Category ID must be in format XX-XXXX (e.g., OS-0001)')
      return
    }
    
    if (!/^\d{8}$/.test(formData.hsnCode)) {
      notify.error('HSN Code must be 8 digits')
      return
    }

    try {
      setLoading(true)
      if (isEdit) {
        await categoriesApi.update(id!, formData)
        notify.success('Category updated successfully')
      } else {
        await categoriesApi.create(formData)
        notify.success('Category created successfully')
      }
      navigate('/categories')
    } catch (error: any) {
      notify.error(error.response?.data?.error || 'Failed to save category')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto py-6 px-4">
      {NotificationBanner}
      <button
        onClick={() => navigate('/categories')}
        className="flex items-center text-gray-600 hover:text-gray-900 mb-4"
      >
        <ArrowLeft className="h-4 w-4 mr-2" />
        Back to Categories
      </button>

      <div className="card p-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">
          {isEdit ? 'Edit Category' : 'Create New Category'}
        </h1>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Category ID * <span className="text-gray-500 text-xs">(Format: XX-XXXX, e.g., OS-0001)</span>
            </label>
            <input
              type="text"
              required
              value={formData.categoryId}
              onChange={(e) => setFormData({ ...formData, categoryId: e.target.value.toUpperCase() })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              placeholder="OS-0001"
              pattern="[A-Z]{2}-\d{4}"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Level 1: Main Category *
            </label>
            <input
              type="text"
              required
              list="level1-options"
              value={formData.level1MainCategory}
              onChange={(e) => setFormData({ ...formData, level1MainCategory: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              placeholder="Office Stationery & Supplies"
            />
            <datalist id="level1-options">
              {level1Options.map(opt => <option key={opt} value={opt} />)}
            </datalist>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Level 2: Sub Category *
            </label>
            <input
              type="text"
              required
              list="level2-options"
              value={formData.level2SubCategory}
              onChange={(e) => setFormData({ ...formData, level2SubCategory: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              placeholder="Writing Instruments"
            />
            <datalist id="level2-options">
              {level2Options.map(opt => <option key={opt} value={opt} />)}
            </datalist>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Level 3: Product Type *
            </label>
            <input
              type="text"
              required
              value={formData.level3ProductType}
              onChange={(e) => setFormData({ ...formData, level3ProductType: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              placeholder="Pens"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              HSN Code * <span className="text-gray-500 text-xs">(8 digits)</span>
            </label>
            <input
              type="text"
              required
              value={formData.hsnCode}
              onChange={(e) => setFormData({ ...formData, hsnCode: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 font-mono"
              placeholder="96081010"
              pattern="\d{8}"
              maxLength={8}
            />
          </div>

          <div className="p-4 bg-gray-50 rounded-lg">
            <p className="text-sm font-medium text-gray-700 mb-1">Full Category Path:</p>
            <p className="text-sm text-gray-600">
              {formData.level1MainCategory || '...'} &gt; {formData.level2SubCategory || '...'} &gt; {formData.level3ProductType || '...'}
            </p>
          </div>

          <div className="flex items-center">
            <input
              type="checkbox"
              id="isActive"
              checked={formData.isActive}
              onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
              className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
            />
            <label htmlFor="isActive" className="ml-2 block text-sm text-gray-900">
              Active
            </label>
          </div>

          <div className="flex gap-4">
            <button
              type="button"
              onClick={() => navigate('/categories')}
              className="btn-secondary flex-1"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="btn-primary flex-1 disabled:opacity-50"
            >
              {loading ? 'Saving...' : isEdit ? 'Update Category' : 'Create Category'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
