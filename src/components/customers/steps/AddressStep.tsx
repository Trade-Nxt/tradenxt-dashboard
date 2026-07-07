import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useEffect, useState } from 'react'
import { Copy } from 'lucide-react'

const addressBlockSchema = z.object({
  addressLine1: z.string().min(1, 'Address line 1 is required'),
  addressLine2: z.string().optional(),
  city: z.string().min(1, 'City is required'),
  state: z.string().min(1, 'State is required'),
  pincode: z.string().regex(/^[1-9][0-9]{5}$/, 'Pincode must be a valid 6-digit number'),
})

const addressSchema = z.object({
  billTo: addressBlockSchema,
  shipTo: addressBlockSchema,
})

type AddressFormData = z.infer<typeof addressSchema>

interface AddressStepProps {
  data: any
  onUpdate: (data: any, key: string) => void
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

function AddressBlock({ prefix, label, register, errors, watch, setValue }: any) {
  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold text-gray-800 uppercase tracking-wide">{label}</h3>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Address Line 1 *</label>
        <input
          {...register(`${prefix}.addressLine1`)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
          placeholder="Building / Street"
        />
        {errors?.[prefix]?.addressLine1 && <p className="text-xs text-red-600 mt-1">{errors[prefix].addressLine1.message}</p>}
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Address Line 2</label>
        <input
          {...register(`${prefix}.addressLine2`)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
          placeholder="Area / Landmark (optional)"
        />
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">City *</label>
          <input
            {...register(`${prefix}.city`)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
            placeholder="Mumbai"
          />
          {errors?.[prefix]?.city && <p className="text-xs text-red-600 mt-1">{errors[prefix].city.message}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">State *</label>
          <select
            {...register(`${prefix}.state`)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
          >
            <option value="">Select state</option>
            {INDIAN_STATES.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          {errors?.[prefix]?.state && <p className="text-xs text-red-600 mt-1">{errors[prefix].state.message}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Pincode *</label>
          <input
            {...register(`${prefix}.pincode`)}
            maxLength={6}
            inputMode="numeric"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
            placeholder="400001"
          />
          {errors?.[prefix]?.pincode && <p className="text-xs text-red-600 mt-1">{errors[prefix].pincode.message}</p>}
        </div>
      </div>
    </div>
  )
}

export default function AddressStep({ data, onUpdate }: AddressStepProps) {
  const { register, formState: { errors }, watch, reset, setValue, getValues } = useForm<AddressFormData>({
    resolver: zodResolver(addressSchema),
    defaultValues: {
      billTo: { addressLine1: '', addressLine2: '', city: '', state: '', pincode: '' },
      shipTo: { addressLine1: '', addressLine2: '', city: '', state: '', pincode: '' },
    }
  })

  useEffect(() => {
    const bt = data.billToAddress
    const st = data.shipToAddress
    const legacyBt = data.addresses?.billing
    const legacySt = data.addresses?.shipping?.[0]

    // Prefer top-level billToAddress/shipToAddress; fall back to legacy
    const resolvedBt = bt?.addressLine1 ? bt : (legacyBt ? {
      addressLine1: legacyBt.street || '',
      addressLine2: '',
      city: legacyBt.city || '',
      state: legacyBt.state || '',
      pincode: legacyBt.pincode || '',
    } : null)

    const resolvedSt = st?.addressLine1 ? st : (legacySt ? {
      addressLine1: legacySt.street || '',
      addressLine2: '',
      city: legacySt.city || '',
      state: legacySt.state || '',
      pincode: legacySt.pincode || '',
    } : null)

    if (resolvedBt || resolvedSt) {
      reset({
        billTo: {
          addressLine1: resolvedBt?.addressLine1 || '',
          addressLine2: resolvedBt?.addressLine2 || '',
          city: resolvedBt?.city || '',
          state: resolvedBt?.state || '',
          pincode: resolvedBt?.pincode || '',
        },
        shipTo: {
          addressLine1: resolvedSt?.addressLine1 || '',
          addressLine2: resolvedSt?.addressLine2 || '',
          city: resolvedSt?.city || '',
          state: resolvedSt?.state || '',
          pincode: resolvedSt?.pincode || '',
        }
      })
    }
  }, [data.billToAddress, data.shipToAddress, data.addresses])

  const watchedData = watch()

  useEffect(() => {
    onUpdate({ ...watchedData.billTo, country: 'India' }, 'billToAddress')
    onUpdate({ ...watchedData.shipTo, country: 'India' }, 'shipToAddress')
    onUpdate({
      billing: {
        street: watchedData.billTo?.addressLine1,
        city: watchedData.billTo?.city,
        state: watchedData.billTo?.state,
        pincode: watchedData.billTo?.pincode,
        country: 'India'
      },
      shipping: watchedData.shipTo?.addressLine1 ? [{
        street: watchedData.shipTo.addressLine1,
        city: watchedData.shipTo.city,
        state: watchedData.shipTo.state,
        pincode: watchedData.shipTo.pincode,
        country: 'India',
        isDefault: true
      }] : []
    }, 'addresses')
  }, [
    watchedData.billTo?.addressLine1, watchedData.billTo?.addressLine2,
    watchedData.billTo?.city, watchedData.billTo?.state, watchedData.billTo?.pincode,
    watchedData.shipTo?.addressLine1, watchedData.shipTo?.addressLine2,
    watchedData.shipTo?.city, watchedData.shipTo?.state, watchedData.shipTo?.pincode,
  ]) // eslint-disable-line react-hooks/exhaustive-deps

  const copyBillToShip = () => {
    const bt = getValues('billTo')
    setValue('shipTo.addressLine1', bt.addressLine1)
    setValue('shipTo.addressLine2', bt.addressLine2 || '')
    setValue('shipTo.city', bt.city)
    setValue('shipTo.state', bt.state)
    setValue('shipTo.pincode', bt.pincode)
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-1">Address Information</h2>
        <p className="text-sm text-gray-500">Enter billing and shipping address. Only one of each is allowed.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-gray-50 border border-gray-200 rounded-xl p-5">
          <AddressBlock prefix="billTo" label="Bill To Address" register={register} errors={errors} watch={watch} setValue={setValue} />
        </div>

        <div className="bg-gray-50 border border-gray-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-gray-800 uppercase tracking-wide">Ship To Address</h3>
            <button
              type="button"
              onClick={copyBillToShip}
              className="flex items-center gap-1.5 text-xs text-primary-600 hover:text-primary-800 font-medium border border-primary-200 rounded-md px-2 py-1 hover:bg-primary-50 transition-colors"
            >
              <Copy className="h-3 w-3" />
              Same as Bill To
            </button>
          </div>
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Address Line 1 *</label>
              <input
                {...register('shipTo.addressLine1')}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
                placeholder="Building / Street"
              />
              {errors?.shipTo?.addressLine1 && <p className="text-xs text-red-600 mt-1">{errors.shipTo.addressLine1.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Address Line 2</label>
              <input
                {...register('shipTo.addressLine2')}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
                placeholder="Area / Landmark (optional)"
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">City *</label>
                <input
                  {...register('shipTo.city')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
                  placeholder="Mumbai"
                />
                {errors?.shipTo?.city && <p className="text-xs text-red-600 mt-1">{errors.shipTo.city.message}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">State *</label>
                <select
                  {...register('shipTo.state')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
                >
                  <option value="">Select state</option>
                  {INDIAN_STATES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
                {errors?.shipTo?.state && <p className="text-xs text-red-600 mt-1">{errors.shipTo.state.message}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Pincode *</label>
                <input
                  {...register('shipTo.pincode')}
                  maxLength={6}
                  inputMode="numeric"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
                  placeholder="400001"
                />
                {errors?.shipTo?.pincode && <p className="text-xs text-red-600 mt-1">{errors.shipTo.pincode.message}</p>}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
