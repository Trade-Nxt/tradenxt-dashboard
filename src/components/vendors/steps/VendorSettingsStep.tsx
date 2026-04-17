import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useEffect } from 'react'

const schema = z.object({
  paymentTerms: z.enum(['advance', 'net_15', 'net_30', 'net_45', 'net_60']),
  creditDays: z.number(),
  isActive: z.boolean(),
  portalAccess: z.boolean(),
  password: z.string().optional(),
  confirmPassword: z.string().optional(),
}).refine(d => !d.portalAccess || (d.password && d.password.length >= 6), {
  message: 'Password must be at least 6 characters',
  path: ['password'],
}).refine(d => !d.portalAccess || d.password === d.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
})

type FormData = z.infer<typeof schema>

const PAYMENT_TERMS_DAYS: Record<string, number> = {
  advance: 0, net_15: 15, net_30: 30, net_45: 45, net_60: 60,
}

const DAYS_OF_WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

interface Props {
  data: any
  onUpdate: (data: any, key: string) => void
}

export default function VendorSettingsStep({ data, onUpdate }: Props) {
  const { register, watch, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      paymentTerms: 'net_30',
      creditDays: 30,
      isActive: true,
      portalAccess: true,
      ...data.settings,
    }
  })

  const preferredDays: string[] = data.settings?.preferredDeliveryDays || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']

  const watchedData = watch()

  // Auto-set creditDays when paymentTerms changes
  useEffect(() => {
    const days = PAYMENT_TERMS_DAYS[watchedData.paymentTerms] ?? 30
    setValue('creditDays', days)
  }, [watchedData.paymentTerms])

  useEffect(() => {
    onUpdate({
      paymentTerms: watchedData.paymentTerms,
      creditDays: watchedData.creditDays,
      preferredDeliveryDays: preferredDays,
      isActive: watchedData.isActive,
      portalAccess: watchedData.portalAccess,
      password: watchedData.portalAccess ? watchedData.password : undefined,
    }, 'settings')
  }, [watchedData.paymentTerms, watchedData.creditDays, watchedData.isActive, watchedData.portalAccess, watchedData.password, watchedData.confirmPassword])

  const handleDayToggle = (day: string, checked: boolean) => {
    const updated = checked
      ? [...preferredDays, day]
      : preferredDays.filter(d => d !== day)
    onUpdate({
      paymentTerms: watchedData.paymentTerms,
      creditDays: watchedData.creditDays,
      preferredDeliveryDays: updated,
      isActive: watchedData.isActive,
      portalAccess: watchedData.portalAccess,
      password: watchedData.portalAccess ? watchedData.password : undefined,
    }, 'settings')
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Settings & Portal Access</h2>
        <p className="text-gray-600 mb-6">Configure vendor preferences and portal access</p>
      </div>

      <div className="space-y-6">
        {/* Payment Terms */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Payment Terms *</label>
          <select {...register('paymentTerms')} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500">
            <option value="advance">Advance Payment</option>
            <option value="net_15">Net 15 Days</option>
            <option value="net_30">Net 30 Days</option>
            <option value="net_45">Net 45 Days</option>
            <option value="net_60">Net 60 Days</option>
          </select>
        </div>

        {/* Credit Days (auto) */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Credit Days</label>
          <input
            {...register('creditDays', { valueAsNumber: true })}
            type="number"
            readOnly
            className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600"
          />
          <p className="text-xs text-gray-500 mt-1">Auto-set based on payment terms</p>
        </div>

        {/* Preferred Delivery Days */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-3">Preferred Delivery Days</label>
          <div className="flex flex-wrap gap-3">
            {DAYS_OF_WEEK.map(day => (
              <label key={day} className="flex items-center">
                <input
                  type="checkbox"
                  checked={preferredDays.includes(day)}
                  onChange={e => handleDayToggle(day, e.target.checked)}
                  className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                />
                <span className="ml-2 text-sm text-gray-700">{day}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Toggles */}
        <div className="space-y-4 border-t border-gray-200 pt-6">
          <label className="flex items-center justify-between">
            <div>
              <span className="text-sm font-medium text-gray-700">Active Status</span>
              <p className="text-xs text-gray-500">Vendor can receive orders when active</p>
            </div>
            <input
              {...register('isActive')}
              type="checkbox"
              className="rounded border-gray-300 text-primary-600 focus:ring-primary-500 h-5 w-5"
            />
          </label>

          <label className="flex items-center justify-between">
            <div>
              <span className="text-sm font-medium text-gray-700">Portal Access</span>
              <p className="text-xs text-gray-500">Enable vendor portal login with email &amp; password</p>
            </div>
            <input
              {...register('portalAccess')}
              type="checkbox"
              className="rounded border-gray-300 text-primary-600 focus:ring-primary-500 h-5 w-5"
            />
          </label>
        </div>

        {/* Password fields — only when portal access is ON */}
        {watchedData.portalAccess && (
          <div className="border border-primary-200 bg-primary-50 rounded-lg p-5 space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-1">Vendor Portal Login Credentials</h3>
              <p className="text-xs text-gray-500">The vendor will use the email from Step 1 and this password to log in to the Vendor Portal.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Password *</label>
                <input
                  {...register('password')}
                  type="password"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  placeholder="Min 6 characters"
                />
                {errors.password && <p className="text-sm text-red-600 mt-1">{errors.password.message}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Confirm Password *</label>
                <input
                  {...register('confirmPassword')}
                  type="password"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  placeholder="Re-enter password"
                />
                {errors.confirmPassword && <p className="text-sm text-red-600 mt-1">{errors.confirmPassword.message}</p>}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
        <p className="text-sm text-yellow-800">
          <strong>Note:</strong> If portal access is enabled, a vendor user account will be created with the email from Step 1 and the password you set here. The vendor can then log in to the Vendor Portal directly.
        </p>
      </div>
    </div>
  )
}
