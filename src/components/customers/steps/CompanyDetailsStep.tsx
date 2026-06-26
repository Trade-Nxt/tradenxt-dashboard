import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useEffect, useState } from 'react'
import { customersApi } from '@/services/api'

const companySchema = z.object({
  companyName: z.string().min(1, 'Company name is required'),
  gstNumber: z.string().optional(),
  panNumber: z.string().optional(),
  primaryContact: z.string().min(1, 'Primary contact is required'),
  email: z.string().email('Invalid email'),
  phone: z.string().regex(/^[0-9]{10}$/, 'Phone must be exactly 10 digits'),
  alternatePhone: z.string().optional(),
})

type CompanyFormData = z.infer<typeof companySchema>

interface CompanyDetailsStepProps {
  data: any
  onUpdate: (data: any, key: string) => void
}

export default function CompanyDetailsStep({ data, onUpdate }: CompanyDetailsStepProps) {
  const { register, formState: { errors }, watch, reset } = useForm<CompanyFormData>({
    resolver: zodResolver(companySchema)
  })

  const [customerType, setCustomerType] = useState<'main_admin' | 'branch' | ''>(
    data.companyDetails?.customerType || ''
  )
  // Lock type if it was already set (edit mode or previously saved)
  const isTypeLocked = !!data.companyDetails?.customerType
  const [parentCustomerId, setParentCustomerId] = useState<string>(
    data.companyDetails?.parentCustomerId || ''
  )
  const [mainClients, setMainClients] = useState<{ _id: string; companyName: string }[]>([])

  useEffect(() => {
    customersApi.getAll({ limit: 500, customerType: 'main_admin' })
      .then(r => setMainClients(r.data?.customers || r.data?.data?.customers || []))
      .catch(() => setMainClients([]))
  }, [])

  useEffect(() => {
    if (data.companyDetails?.companyName) {
      reset({
        companyName: data.companyDetails.companyName,
        gstNumber: data.companyDetails.gstNumber || '',
        panNumber: data.companyDetails.panNumber || '',
        primaryContact: data.companyDetails.contactDetails?.primaryContact || '',
        email: data.companyDetails.contactDetails?.email || '',
        phone: data.companyDetails.contactDetails?.phone || '',
        alternatePhone: data.companyDetails.contactDetails?.alternatePhone || ''
      })
    }
  }, [data.companyDetails, reset])

  const watchedData = watch()

  useEffect(() => {
    if (!customerType) return
    onUpdate({
      companyName: watchedData.companyName,
      gstNumber: watchedData.gstNumber,
      panNumber: watchedData.panNumber,
      customerType: customerType || undefined,
      parentCustomerId: customerType === 'branch' ? parentCustomerId : null,
      contactDetails: {
        primaryContact: watchedData.primaryContact,
        email: watchedData.email,
        phone: watchedData.phone,
        alternatePhone: watchedData.alternatePhone
      }
    }, 'companyDetails')
  }, [watchedData.companyName, watchedData.gstNumber, watchedData.panNumber,
      watchedData.primaryContact, watchedData.email, watchedData.phone,
      watchedData.alternatePhone, customerType, parentCustomerId])

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Company Details</h2>
        <p className="text-gray-600 mb-6">Enter the basic company information</p>
      </div>

      {/* Customer Type */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Customer Type *</label>
        {isTypeLocked ? (
          <p className="text-sm font-semibold text-gray-900 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 inline-block">
            {customerType === 'main_admin' ? 'Main Client' : 'Branch'}
          </p>
        ) : (
          <div className="flex gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                value="main_admin"
                checked={customerType === 'main_admin'}
                onChange={() => { setCustomerType('main_admin'); setParentCustomerId('') }}
                className="text-primary-600 focus:ring-primary-500"
              />
              <span className="text-sm font-medium text-gray-700">Main Client</span>
              <span className="text-xs text-gray-400">(top-level company)</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                value="branch"
                checked={customerType === 'branch'}
                onChange={() => setCustomerType('branch')}
                className="text-primary-600 focus:ring-primary-500"
              />
              <span className="text-sm font-medium text-gray-700">Branch</span>
              <span className="text-xs text-gray-400">(belongs to a main client)</span>
            </label>
          </div>
        )}
      </div>

      {/* Parent client selector — only for branch */}
      {customerType === 'branch' && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Parent Main Client *</label>
          <select
            value={parentCustomerId}
            onChange={e => setParentCustomerId(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
          >
            <option value="">-- Select Main Client --</option>
            {mainClients.map(c => (
              <option key={c._id} value={c._id}>{c.companyName}</option>
            ))}
          </select>
          {customerType === 'branch' && !parentCustomerId && (
            <p className="text-xs text-amber-600 mt-1">A parent main client must be selected for a branch</p>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-2">Company Name *</label>
          <input
            {...register('companyName')}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            placeholder="Enter company name"
          />
          {errors.companyName && <p className="text-sm text-red-600 mt-1">{errors.companyName.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">GST Number</label>
          <input
            {...register('gstNumber')}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            placeholder="22AAAAA0000A1Z5"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">PAN Number</label>
          <input
            {...register('panNumber')}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            placeholder="AAAAA0000A"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Primary Contact *</label>
          <input
            {...register('primaryContact')}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            placeholder="Contact person name"
          />
          {errors.primaryContact && <p className="text-sm text-red-600 mt-1">{errors.primaryContact.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Email *</label>
          <input
            {...register('email')}
            type="email"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            placeholder="company@example.com"
          />
          {errors.email && <p className="text-sm text-red-600 mt-1">{errors.email.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Phone *</label>
          <input
            {...register('phone')}
            maxLength={10}
            inputMode="numeric"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            placeholder="9876543210"
          />
          {errors.phone && <p className="text-sm text-red-600 mt-1">{errors.phone.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Alternate Phone</label>
          <input
            {...register('alternatePhone')}
            maxLength={10}
            inputMode="numeric"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            placeholder="9876543211"
          />
        </div>
      </div>
    </div>
  )
}
