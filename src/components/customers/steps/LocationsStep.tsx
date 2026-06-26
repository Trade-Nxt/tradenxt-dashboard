import { useState, useEffect, useRef } from 'react'
import { Plus, Trash2, MapPin } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

const locationSchema = z.object({
  name: z.string().min(1, 'Location name is required'),
  type: z.enum(['plant', 'warehouse', 'office']),
  street: z.string().min(1, 'Street is required'),
  city: z.string().min(1, 'City is required'),
  state: z.string().min(1, 'State is required'),
  pincode: z.string().min(6, 'Pincode must be at least 6 digits'),
  monthlyBudget: z.number().min(0, 'Budget must be positive'),
  budgetPeriod: z.enum(['monthly', 'quarterly']),
})

type LocationFormData = z.infer<typeof locationSchema>

interface LocationsStepProps {
  data: any
  onUpdate: (data: any, key: string) => void
}

export default function LocationsStep({ data, onUpdate }: LocationsStepProps) {
  const [locations, setLocations] = useState(data.locations || [])
  const [showForm, setShowForm] = useState(false)
  const [editingIndex, setEditingIndex] = useState(-1)
  const initialized = useRef(false)

  const { register, handleSubmit, formState: { errors }, reset } = useForm<LocationFormData>({
    resolver: zodResolver(locationSchema),
    defaultValues: {
      budgetPeriod: 'monthly',
      monthlyBudget: 0
    }
  })

  useEffect(() => {
    if (initialized.current) {
      onUpdate(locations, 'locations')
    } else {
      initialized.current = true
    }
  }, [locations])

  const handleAddLocation = (formData: LocationFormData) => {
    const newLocation = {
      ...formData,
      address: {
        street: formData.street,
        city: formData.city,
        state: formData.state,
        pincode: formData.pincode
      },
      budgetUsed: 0,
      isActive: true
    }

    if (editingIndex >= 0) {
      const updated = [...locations]
      updated[editingIndex] = newLocation
      setLocations(updated)
      setEditingIndex(-1)
    } else {
      setLocations([...locations, newLocation])
    }

    reset()
    setShowForm(false)
  }

  const handleEdit = (index: number) => {
    const location = locations[index]
    reset({
      name: location.name,
      type: location.type,
      street: location.address.street,
      city: location.address.city,
      state: location.address.state,
      pincode: location.address.pincode,
      monthlyBudget: location.monthlyBudget,
      budgetPeriod: location.budgetPeriod
    })
    setEditingIndex(index)
    setShowForm(true)
  }

  const handleDelete = (index: number) => {
    setLocations(locations.filter((_, i) => i !== index))
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Location Setup</h2>
        <p className="text-gray-600 mb-6">Add branches, plants, warehouses, or offices</p>
      </div>

      {/* Existing Locations */}
      {locations.length > 0 && (
        <div className="space-y-4">
          {locations.map((location, index) => (
            <div key={index} className="border border-gray-200 rounded-lg p-4">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <MapPin className="h-4 w-4 text-gray-500" />
                    <h3 className="font-medium text-gray-900">{location.name}</h3>
                    <span className="px-2 py-1 text-xs bg-gray-100 text-gray-700 rounded-full capitalize">
                      {location.type}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600">
                    {location.address.street}, {location.address.city}, {location.address.state} - {location.address.pincode}
                  </p>
                  <p className="text-sm text-gray-600 mt-1">
                    Budget: ₹{location.monthlyBudget.toLocaleString()} ({location.budgetPeriod})
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleEdit(index)}
                    className="text-primary-600 hover:text-primary-800 text-sm"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(index)}
                    className="text-red-600 hover:text-red-800"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Location Form */}
      {showForm ? (
        <div className="border border-gray-200 rounded-lg p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            {editingIndex >= 0 ? 'Edit Location' : 'Add New Location'}
          </h3>
          <form onSubmit={handleSubmit(handleAddLocation)} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Location Name *</label>
                <input
                  {...register('name')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  placeholder="Main Office"
                />
                {errors.name && <p className="text-sm text-red-600 mt-1">{errors.name.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Type *</label>
                <select
                  {...register('type')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                >
                  <option value="office">Office</option>
                  <option value="plant">Plant</option>
                  <option value="warehouse">Warehouse</option>
                </select>
                {errors.type && <p className="text-sm text-red-600 mt-1">{errors.type.message}</p>}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Street Address *</label>
              <input
                {...register('street')}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                placeholder="123 Business Street"
              />
              {errors.street && <p className="text-sm text-red-600 mt-1">{errors.street.message}</p>}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">City *</label>
                <input
                  {...register('city')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  placeholder="Mumbai"
                />
                {errors.city && <p className="text-sm text-red-600 mt-1">{errors.city.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">State *</label>
                <input
                  {...register('state')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  placeholder="Maharashtra"
                />
                {errors.state && <p className="text-sm text-red-600 mt-1">{errors.state.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Pincode *</label>
                <input
                  {...register('pincode')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  placeholder="400001"
                />
                {errors.pincode && <p className="text-sm text-red-600 mt-1">{errors.pincode.message}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Budget Amount *</label>
                <input
                  {...register('monthlyBudget', { valueAsNumber: true })}
                  type="number"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  placeholder="100000"
                />
                {errors.monthlyBudget && <p className="text-sm text-red-600 mt-1">{errors.monthlyBudget.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Budget Period *</label>
                <select
                  {...register('budgetPeriod')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                >
                  <option value="monthly">Monthly</option>
                  <option value="quarterly">Quarterly</option>
                </select>
              </div>
            </div>

            <div className="flex gap-3">
              <button type="submit" className="btn-primary">
                {editingIndex >= 0 ? 'Update Location' : 'Add Location'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowForm(false)
                  setEditingIndex(-1)
                  reset()
                }}
                className="btn-secondary"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      ) : (
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 px-4 py-2 border-2 border-dashed border-gray-300 rounded-lg text-gray-600 hover:border-primary-300 hover:text-primary-600 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add Location
        </button>
      )}
    </div>
  )
}