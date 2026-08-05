import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useEffect } from 'react'

const schema = z.object({
  companyName: z.string().min(1, 'Company name is required'),
  brandName: z.string().optional(),
  gstNumber: z.string().regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, 'Invalid GST format').or(z.literal('')).optional(),
  panNumber: z.string().regex(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, 'Invalid PAN format').or(z.literal('')).optional(),
  primaryContact: z.string().min(1, 'Primary contact is required'),
  email: z.string().email('Invalid email'),
  phone: z.string().regex(/^[0-9]{10}$/, 'Phone must be exactly 10 digits'),
  alternatePhone: z.string().optional(),
})

type FormData = z.infer<typeof schema>

interface Props {
  data: any
  onUpdate: (data: any, key: string) => void
  isEditMode?: boolean
}

export default function VendorCompanyDetailsStep({ data, onUpdate }: Props) {
  const { register, formState: { errors }, watch, reset } = useForm<FormData>({
    resolver: zodResolver(schema)
  })

  useEffect(() => {
    if (data.companyDetails?.companyName) {
      reset({
        companyName: data.companyDetails.companyName,
        brandName: data.companyDetails.brandName || '',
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
    if (!watchedData.companyName) return
    onUpdate({
      companyName: watchedData.companyName,
      brandName: watchedData.brandName || null,
      gstNumber: watchedData.gstNumber,
      panNumber: watchedData.panNumber,
      contactDetails: {
        primaryContact: watchedData.primaryContact,
        email: watchedData.email,
        phone: watchedData.phone,
        alternatePhone: watchedData.alternatePhone
      }
    }, 'companyDetails')
  }, [watchedData.companyName, watchedData.brandName, watchedData.gstNumber, watchedData.panNumber, watchedData.primaryContact, watchedData.email, watchedData.phone, watchedData.alternatePhone])

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Company Details</h2>
        <p className="text-gray-600 mb-6">Enter the vendor's basic company information</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-2">Company Name *</label>
          <input {...register('companyName')} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500" placeholder="Enter company name" />
          {errors.companyName && <p className="text-sm text-red-600 mt-1">{errors.companyName.message}</p>}
        </div>

        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-2">Brand name</label>
          <input {...register('brandName')} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500" placeholder="Enter brand or trade name (if different from business name)" />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">GST Number</label>
          <input {...register('gstNumber')} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500" placeholder="22AAAAA0000A1Z5" />
          {errors.gstNumber && <p className="text-sm text-red-600 mt-1">{errors.gstNumber.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">PAN Number</label>
          <input {...register('panNumber')} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500" placeholder="AAAAA0000A" />
          {errors.panNumber && <p className="text-sm text-red-600 mt-1">{errors.panNumber.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Primary Contact *</label>
          <input {...register('primaryContact')} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500" placeholder="Contact person name" />
          {errors.primaryContact && <p className="text-sm text-red-600 mt-1">{errors.primaryContact.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Email *</label>
          <input {...register('email')} type="email" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500" placeholder="vendor@example.com" />
          {errors.email && <p className="text-sm text-red-600 mt-1">{errors.email.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Phone *</label>
          <input {...register('phone')} maxLength={10} inputMode="numeric"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500" placeholder="9876543210" />
          {errors.phone && <p className="text-sm text-red-600 mt-1">{errors.phone.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Alternate Phone</label>
          <input {...register('alternatePhone')} maxLength={10} inputMode="numeric"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500" placeholder="9876543211" />
        </div>
      </div>
    </div>
  )
}
