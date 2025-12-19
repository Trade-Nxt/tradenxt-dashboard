import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useEffect } from 'react'

const addressSchema = z.object({
  billingStreet: z.string().min(1, 'Billing street is required'),
  billingCity: z.string().min(1, 'Billing city is required'),
  billingState: z.string().min(1, 'Billing state is required'),
  billingPincode: z.string().min(6, 'Billing pincode must be at least 6 digits'),
})

type AddressFormData = z.infer<typeof addressSchema>

interface AddressStepProps {
  data: any
  onUpdate: (data: any, key: string) => void
}

export default function AddressStep({ data, onUpdate }: AddressStepProps) {
  const { register, formState: { errors }, watch, reset } = useForm<AddressFormData>({
    resolver: zodResolver(addressSchema)
  })

  useEffect(() => {
    if (data.addresses?.billing) {
      reset({
        billingStreet: data.addresses.billing.street || '',
        billingCity: data.addresses.billing.city || '',
        billingState: data.addresses.billing.state || '',
        billingPincode: data.addresses.billing.pincode || ''
      })
    }
  }, [data.addresses?.billing?.street, reset])

  const watchedData = watch()

  useEffect(() => {
    if (!watchedData.billingStreet) return
    const formData = {
      billing: {
        street: watchedData.billingStreet,
        city: watchedData.billingCity,
        state: watchedData.billingState,
        pincode: watchedData.billingPincode,
        country: 'India'
      },
      shipping: []
    }
    onUpdate(formData, 'addresses')
  }, [watchedData.billingStreet, watchedData.billingCity, watchedData.billingState, watchedData.billingPincode])

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Address Information</h2>
        <p className="text-gray-600 mb-6">Enter billing address details</p>
      </div>

      <div className="space-y-4">
        <h3 className="text-lg font-medium text-gray-900">Billing Address</h3>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Street Address *</label>
          <input
            {...register('billingStreet')}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            placeholder="123 Business Street"
          />
          {errors.billingStreet && <p className="text-sm text-red-600 mt-1">{errors.billingStreet.message}</p>}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">City *</label>
            <input
              {...register('billingCity')}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              placeholder="Mumbai"
            />
            {errors.billingCity && <p className="text-sm text-red-600 mt-1">{errors.billingCity.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">State *</label>
            <input
              {...register('billingState')}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              placeholder="Maharashtra"
            />
            {errors.billingState && <p className="text-sm text-red-600 mt-1">{errors.billingState.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Pincode *</label>
            <input
              {...register('billingPincode')}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              placeholder="400001"
            />
            {errors.billingPincode && <p className="text-sm text-red-600 mt-1">{errors.billingPincode.message}</p>}
          </div>
        </div>
      </div>
    </div>
  )
}