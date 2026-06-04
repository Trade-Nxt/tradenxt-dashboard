import { useState, useEffect } from 'react'
import { Search, Plus, X } from 'lucide-react'
import { categoriesApi } from '@/services/api'

interface Props {
  data: any
  onUpdate: (data: any, key: string) => void
}

export default function VendorCategoriesStep({ data, onUpdate }: Props) {
  const [availableCategories, setAvailableCategories] = useState<any[]>([])
  const [selected, setSelected] = useState<any[]>(data.categories || [])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    categoriesApi.getAll({ limit: 1000 })
      .then(res => {
        const cats = res.data?.data?.categories || []
        setAvailableCategories(cats.map((c: any) => ({
          ...c,
          fullLabel: [c.level1MainCategory, c.level2SubCategory, c.level3ProductType].filter(Boolean).join(' > '),
        })))
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    onUpdate(selected, 'categories')
  }, [selected])

  const addCategory = (cat: any) => {
    if (selected.find(s => s.categoryId === cat._id)) return
    setSelected([...selected, {
      categoryId: cat._id,
      categoryName: cat.fullLabel,
      leadTimeDays: 7,
      priceListUploaded: false,
    }])
  }

  const removeCategory = (categoryId: string) => {
    setSelected(selected.filter(s => s.categoryId !== categoryId))
  }

  const updateLeadTime = (categoryId: string, days: number) => {
    setSelected(selected.map(s => s.categoryId === categoryId ? { ...s, leadTimeDays: days } : s))
  }

  const togglePriceList = (categoryId: string) => {
    setSelected(selected.map(s => s.categoryId === categoryId ? { ...s, priceListUploaded: !s.priceListUploaded } : s))
  }

  const filtered = search.trim()
    ? availableCategories.filter(c =>
        c.fullLabel.toLowerCase().includes(search.toLowerCase())
      )
    : availableCategories

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Categories</h2>
        <p className="text-gray-600 mb-6">Select categories this vendor can supply (optional)</p>
      </div>

      {/* Selected categories */}
      {selected.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-medium text-gray-700">Selected Categories ({selected.length})</h3>
          {selected.map(cat => (
            <div key={cat.categoryId} className="flex items-center gap-4 p-3 bg-green-50 border border-green-200 rounded-lg">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">{cat.categoryName}</p>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1">
                  <label className="text-xs text-gray-500">Lead time:</label>
                  <input
                    type="number"
                    min={1}
                    value={cat.leadTimeDays}
                    onChange={e => updateLeadTime(cat.categoryId, parseInt(e.target.value) || 7)}
                    className="w-16 px-2 py-1 border border-gray-300 rounded text-sm text-center"
                  />
                  <span className="text-xs text-gray-500">days</span>
                </div>
                <label className="flex items-center gap-1">
                  <input
                    type="checkbox"
                    checked={cat.priceListUploaded}
                    onChange={() => togglePriceList(cat.categoryId)}
                    className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                  />
                  <span className="text-xs text-gray-600">Price list</span>
                </label>
                <button onClick={() => removeCategory(cat.categoryId)} className="text-red-500 hover:text-red-700">
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Search & add */}
      <div>
        <div className="relative mb-3">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search categories..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
          />
        </div>

        {loading ? (
          <div className="text-center py-4">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-600 mx-auto"></div>
          </div>
        ) : (
          <div className="max-h-48 overflow-y-auto border border-gray-200 rounded-lg divide-y divide-gray-100">
            {filtered.length === 0 ? (
              <p className="text-sm text-gray-500 p-3 text-center">No categories found</p>
            ) : (
              filtered.map(cat => {
                const isSelected = selected.some(s => s.categoryId === cat._id)
                return (
                  <div key={cat._id} className="flex items-center justify-between px-3 py-2 hover:bg-gray-50">
                    <span className="text-sm text-gray-900">
                      {cat.fullLabel}
                    </span>
                    {isSelected ? (
                      <span className="text-xs text-green-600 font-medium">Added</span>
                    ) : (
                      <button onClick={() => addCategory(cat)} className="text-primary-600 hover:text-primary-800">
                        <Plus className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                )
              })
            )}
          </div>
        )}
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <p className="text-sm text-blue-800">
          This step is optional. You can add categories later from the vendor management panel.
        </p>
      </div>
    </div>
  )
}
