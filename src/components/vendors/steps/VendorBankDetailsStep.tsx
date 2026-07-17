import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useEffect } from 'react'

const schema = z.object({
  accountHolderName: z.string().min(1, 'Account holder name is required'),
  bankName: z.string().min(1, 'Bank name is required'),
  accountNumber: z.string().min(9, 'Account number must be at least 9 digits').max(18, 'Account number cannot exceed 18 digits').regex(/^[0-9]+$/, 'Account number must contain only digits'),
  confirmAccountNumber: z.string().min(1, 'Please confirm account number'),
  ifscCode: z.string().regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, 'Invalid IFSC format (e.g. SBIN0001234)'),
  branch: z.string().min(1, 'Branch name is required'),
  accountType: z.enum(['savings', 'current']),
}).refine(d => d.accountNumber === d.confirmAccountNumber, {
  message: 'Account numbers do not match',
  path: ['confirmAccountNumber'],
})

type FormData = z.infer<typeof schema>

interface Props {
  data: any
  onUpdate: (data: any, key: string) => void
}

export default function VendorBankDetailsStep({ data, onUpdate }: Props) {
  const { register, formState: { errors }, watch, reset } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { accountType: 'current' }
  })

  useEffect(() => {
    if (data.bankDetails?.accountNumber) {
      reset({
        accountHolderName: data.bankDetails.accountHolderName || '',
        bankName: data.bankDetails.bankName || '',
        accountNumber: data.bankDetails.accountNumber || '',
        confirmAccountNumber: data.bankDetails.accountNumber || '',
        ifscCode: data.bankDetails.ifscCode || '',
        branch: data.bankDetails.branch || '',
        accountType: data.bankDetails.accountType || 'current',
      })
    }
  }, [data.bankDetails, reset])

  const watchedData = watch()

  useEffect(() => {
    if (!watchedData.accountHolderName) return
    onUpdate({
      accountHolderName: watchedData.accountHolderName,
      bankName: watchedData.bankName,
      accountNumber: watchedData.accountNumber,
      ifscCode: watchedData.ifscCode,
      branch: watchedData.branch,
      accountType: watchedData.accountType,
    }, 'bankDetails')
  }, [watchedData.accountHolderName, watchedData.bankName, watchedData.accountNumber, watchedData.ifscCode, watchedData.branch, watchedData.accountType])

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Bank Details</h2>
        <p className="text-gray-600 mb-6">Enter the vendor's bank account information</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-2">Account Holder Name *</label>
          <input {...register('accountHolderName')} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500" placeholder="Account holder name" />
          {errors.accountHolderName && <p className="text-sm text-red-600 mt-1">{errors.accountHolderName.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Bank Name *</label>
          <input {...register('bankName')} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500" placeholder="State Bank of India" />
          {errors.bankName && <p className="text-sm text-red-600 mt-1">{errors.bankName.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">IFSC Code *</label>
          <input {...register('ifscCode')} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 uppercase" placeholder="SBIN0001234" />
          {errors.ifscCode && <p className="text-sm text-red-600 mt-1">{errors.ifscCode.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Branch Name *</label>
          <input {...register('branch')} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500" placeholder="Main Branch, Mumbai" />
          {errors.branch && <p className="text-sm text-red-600 mt-1">{errors.branch.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Account Number *</label>
          <input {...register('accountNumber')} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500" placeholder="Enter account number" />
          {errors.accountNumber && <p className="text-sm text-red-600 mt-1">{errors.accountNumber.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Confirm Account Number *</label>
          <input {...register('confirmAccountNumber')} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500" placeholder="Re-enter account number" />
          {errors.confirmAccountNumber && <p className="text-sm text-red-600 mt-1">{errors.confirmAccountNumber.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Account Type *</label>
          <select {...register('accountType')} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500">
            <option value="current">Current</option>
            <option value="savings">Savings</option>
          </select>
        </div>
      </div>
    </div>
  )
}
