import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useEffect, useState } from 'react'

const schema = z.object({
  regStreet: z.string().optional(),
  regCity: z.string().optional(),
  regState: z.string().optional(),
  regPincode: z.string().optional(),
  regCountry: z.string().optional(),
  whStreet: z.string().optional(),
  whCity: z.string().optional(),
  whState: z.string().optional(),
  whPincode: z.string().optional(),
  whCountry: z.string().optional(),
})

type FormData = z.infer<typeof schema>

interface Props {
  data: any
  onUpdate: (data: any, key: string) => void
}

export default function VendorAddressStep({ data, onUpdate }: Props) {
  const [sameAsRegistered, setSameAsRegistered] = useState(false)

  const { register, watch, reset, setValue } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      regCountry: 'India',
      whCountry: 'India',
    }
  })

  useEffect(() => {
    if (data.addresses?.registered) {
      reset({
        regStreet: data.addresses.registered.street || '',
        regCity: data.addresses.registered.city || '',
        regState: data.addresses.registered.state || '',
        regPincode: data.addresses.registered.pincode || '',
        regCountry: data.addresses.registered.country || 'India',
        whStreet: data.addresses.warehouse?.street || '',
        whCity: data.addresses.warehouse?.city || '',
        whState: data.addresses.warehouse?.state || '',
        whPincode: data.addresses.warehouse?.pincode || '',
        whCountry: data.addresses.warehouse?.country || 'India',
      })
    }
  }, [data.addresses, reset])

  const watchedData = watch()

  useEffect(() => {
    if (sameAsRegistered) {
      setValue('whStreet', watchedData.regStreet || '')
      setValue('whCity', watchedData.regCity || '')
      setValue('whState', watchedData.regState || '')
      setValue('whPincode', watchedData.regPincode || '')
      setValue('whCountry', watchedData.regCountry || 'India')
    }
  }, [sameAsRegistered, watchedData.regStreet, watchedData.regCity, watchedData.regState, watchedData.regPincode, watchedData.regCountry])

  useEffect(() => {
    onUpdate({
      registered: {
        street: watchedData.regStreet,
        city: watchedData.regCity,
        state: watchedData.regState,
        pincode: watchedData.regPincode,
        country: watchedData.regCountry || 'India',
      },
      warehouse: {
        street: watchedData.whStreet,
        city: watchedData.whCity,
        state: watchedData.whState,
        pincode: watchedData.whPincode,
        country: watchedData.whCountry || 'India',
      }
    }, 'addresses')
  }, [watchedData.regStreet, watchedData.regCity, watchedData.regState, watchedData.regPincode, watchedData.whStreet, watchedData.whCity, watchedData.whState, watchedData.whPincode])

  const addressFields = (prefix: 'reg' | 'wh', disabled = false) => (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Street Address</label>
        <input {...register(`${prefix}Street` as any)} disabled={disabled} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 disabled:bg-gray-100" placeholder="123 Business Street" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">City</label>
          <input {...register(`${prefix}City` as any)} disabled={disabled} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 disabled:bg-gray-100" placeholder="Mumbai" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">State</label>
          <input {...register(`${prefix}State` as any)} disabled={disabled} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 disabled:bg-gray-100" placeholder="Maharashtra" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Pincode</label>
          <input {...register(`${prefix}Pincode` as any)} disabled={disabled} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 disabled:bg-gray-100" placeholder="400001" />
        </div>
      </div>
    </div>
  )

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Address Information</h2>
        <p className="text-gray-600 mb-6">Enter registered and warehouse/pickup addresses</p>
      </div>

      <div className="space-y-6">
        <h3 className="text-lg font-medium text-gray-900">Registered Address</h3>
        {addressFields('reg')}
      </div>

      <div className="border-t border-gray-200 pt-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-medium text-gray-900">Warehouse / Pickup Address</h3>
          <label className="flex items-center">
            <input
              type="checkbox"
              checked={sameAsRegistered}
              onChange={(e) => setSameAsRegistered(e.target.checked)}
              className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
            />
            <span className="ml-2 text-sm text-gray-700">Same as registered address</span>
          </label>
        </div>
        {addressFields('wh', sameAsRegistered)}
      </div>
    </div>
  )
}
