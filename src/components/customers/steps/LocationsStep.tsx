import { useState, useEffect, useRef, forwardRef, useImperativeHandle } from 'react'
import { Pencil, Trash2, MapPin, Building2 } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

const locationSchema = z.object({
  name: z.string().min(1, 'Location name is required'),
  street: z.string().min(1, 'Street is required'),
  city: z.string().min(1, 'City is required'),
  state: z.string().min(1, 'State is required'),
  pincode: z.string().min(6, 'Pincode must be at least 6 digits'),
})

type LocationFormData = z.infer<typeof locationSchema>

interface LocationsStepProps {
  data: any
  onUpdate: (data: any, key: string) => void
}

export interface LocationsStepHandle {
  tryAutoSave: () => Promise<boolean>
}

const INDIAN_STATES = [
  'Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Goa','Gujarat',
  'Haryana','Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh',
  'Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab',
  'Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh',
  'Uttarakhand','West Bengal','Andaman and Nicobar Islands','Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu','Delhi','Jammu and Kashmir',
  'Ladakh','Lakshadweep','Puducherry'
]

const LocationsStep = forwardRef<LocationsStepHandle, LocationsStepProps>(({ data, onUpdate }, ref) => {
  const isHQ = data.companyDetails?.customerType !== 'branch'
  const companyName = data.companyDetails?.companyName?.trim() || ''
  const defaultLocationName = companyName
    ? `${companyName} ${isHQ ? 'Headquarters' : 'Branch'}`
    : ''
  const [locations, setLocations] = useState<any[]>(data.locations || [])
  const [showForm, setShowForm] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const initialized = useRef(false)
  const submitBtnRef = useRef<HTMLButtonElement>(null)

  const { register, handleSubmit, formState: { errors }, reset, getValues, trigger } = useForm<LocationFormData>({
    resolver: zodResolver(locationSchema),
    defaultValues: {}
  })

  useEffect(() => {
    if (initialized.current) {
      onUpdate(locations, 'locations')
    } else {
      initialized.current = true
    }
  }, [locations])

  // Expose tryAutoSave to parent — if form is open, validate and save before navigating
  useImperativeHandle(ref, () => ({
    tryAutoSave: () => new Promise<boolean>((resolve) => {
      if (!showForm) { resolve(true); return }
      handleSubmit(
        (formData) => { handleSave(formData); resolve(true) },
        () => resolve(false) // validation failed — block navigation
      )()
    })
  }))

  const handleSave = (formData: LocationFormData) => {
    const loc = {
      name: formData.name,
      type: 'office' as const,
      address: { street: formData.street, city: formData.city, state: formData.state, pincode: formData.pincode },
      isActive: true,
    }
    setLocations([loc])
    reset()
    setShowForm(false)
    setIsEditing(false)
  }

  const handleEdit = () => {
    const loc = locations[0]
    const currentName = loc.name || ''
    // If the stored name looks like just a city (no suffix), upgrade to full default name
    const suggestedName = defaultLocationName && !currentName.toLowerCase().includes('headquarter') && !currentName.toLowerCase().includes('branch')
      ? defaultLocationName
      : currentName
    reset({
      name: suggestedName,
      street: loc.address?.street || '',
      city: loc.address?.city || '',
      state: loc.address?.state || '',
      pincode: loc.address?.pincode || '',
    })
    setIsEditing(true)
    setShowForm(true)
  }

  const handleDelete = () => {
    setLocations([])
    setShowForm(false)
    setIsEditing(false)
  }

  const locationLabel = isHQ ? 'Headquarters Address' : 'Branch Address'
  const locationHint = isHQ
    ? 'This is your headquarters address. Only one location is allowed here.'
    : "This is this branch's address. Only one location is allowed here."

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-1">Location Setup</h2>
        <p className="text-sm text-gray-500">{locationHint}</p>
      </div>

      {locations.length > 0 && !showForm && (
        <div className="border border-primary-200 bg-primary-50 rounded-xl p-5">
          <div className="flex items-start justify-between">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 p-2 bg-primary-100 rounded-lg">
                <Building2 className="h-4 w-4 text-primary-600" />
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-semibold text-gray-900">{locations[0].name}</h3>
                  <span className="px-2 py-0.5 text-xs bg-primary-100 text-primary-700 rounded-full font-medium">
                    {locationLabel}
                  </span>
                </div>
                <p className="text-sm text-gray-600">
                  {locations[0].address?.street}, {locations[0].address?.city}, {locations[0].address?.state} — {locations[0].address?.pincode}
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={handleEdit} className="p-1.5 text-gray-500 hover:text-primary-600 hover:bg-primary-100 rounded-lg transition-colors">
                <Pencil className="h-4 w-4" />
              </button>
              <button onClick={handleDelete} className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {showForm && (
        <div className="border border-gray-200 rounded-xl p-6 bg-white shadow-sm">
          <div className="flex items-center gap-2 mb-5">
            <MapPin className="h-4 w-4 text-primary-600" />
            <h3 className="text-base font-semibold text-gray-900">
              {isEditing ? `Edit ${locationLabel}` : `Add ${locationLabel}`}
            </h3>
          </div>
          <form onSubmit={handleSubmit(handleSave)} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Location Name *</label>
              <input
                {...register('name')}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
                placeholder={isHQ ? 'e.g. Head Office' : 'e.g. Mumbai Branch'}
              />
              {errors.name && <p className="text-xs text-red-600 mt-1">{errors.name.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Street Address *</label>
              <input
                {...register('street')}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
                placeholder="123 Business Street"
              />
              {errors.street && <p className="text-xs text-red-600 mt-1">{errors.street.message}</p>}
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">City *</label>
                <input
                  {...register('city')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
                  placeholder="Mumbai"
                />
                {errors.city && <p className="text-xs text-red-600 mt-1">{errors.city.message}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">State *</label>
                <select
                  {...register('state')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
                >
                  <option value="">Select state</option>
                  {INDIAN_STATES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
                {errors.state && <p className="text-xs text-red-600 mt-1">{errors.state.message}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Pincode *</label>
                <input
                  {...register('pincode')}
                  maxLength={6}
                  inputMode="numeric"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
                  placeholder="400001"
                />
                {errors.pincode && <p className="text-xs text-red-600 mt-1">{errors.pincode.message}</p>}
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button ref={submitBtnRef} type="submit" className="btn-primary text-sm">
                {isEditing ? 'Update Location' : 'Save Location'}
              </button>
              <button
                type="button"
                onClick={() => { setShowForm(false); setIsEditing(false); reset() }}
                className="btn-secondary text-sm"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {locations.length === 0 && !showForm && (
        <button
          onClick={() => { reset({ name: defaultLocationName }); setShowForm(true) }}
          className="flex items-center gap-2 px-4 py-3 border-2 border-dashed border-gray-300 rounded-xl text-gray-500 hover:border-primary-400 hover:text-primary-600 hover:bg-primary-50 transition-colors w-full justify-center text-sm font-medium"
        >
          <MapPin className="h-4 w-4" />
          Add {locationLabel}
        </button>
      )}
    </div>
  )
})

LocationsStep.displayName = 'LocationsStep'
export default LocationsStep
