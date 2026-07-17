import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useEffect } from 'react'

const settingsSchema = z.object({
  accessModes: z.array(z.enum(['web', 'mobile'])).min(1, 'Select at least one access mode'),
  paymentTerms: z.enum(['net_15', 'net_30', 'net_45', 'net_60', 'advance']),
})

type SettingsFormData = z.infer<typeof settingsSchema>

interface SettingsStepProps {
  data: any
  onUpdate: (data: any, key: string) => void
}

export default function SettingsStep({ data, onUpdate }: SettingsStepProps) {
  const { register, formState: { errors }, watch, setValue } = useForm<SettingsFormData>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      accessModes: data.settings?.accessModes || ['web'],
      paymentTerms: data.settings?.paymentTerms || 'net_30',
    }
  })

  const watchedData = watch()

  useEffect(() => {
    onUpdate({
      ...watchedData,
      approvalRequired: true, // always enabled
    }, 'settings')
  }, [watchedData.accessModes, watchedData.paymentTerms])

  const handleAccessModeChange = (mode: 'web' | 'mobile', checked: boolean) => {
    const current = watchedData.accessModes || []
    setValue('accessModes', checked ? [...current, mode] : current.filter(m => m !== mode))
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-1">Settings Configuration</h2>
        <p className="text-sm text-gray-500">Configure access and payment preferences for this customer.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Access Modes */}
        <div className="bg-gray-50 border border-gray-200 rounded-xl p-5">
          <label className="block text-sm font-semibold text-gray-800 mb-3">Access Modes *</label>
          <div className="space-y-3">
            {(['web', 'mobile'] as const).map(mode => (
              <label key={mode} className="flex items-center gap-3 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={watchedData.accessModes?.includes(mode) || false}
                  onChange={e => handleAccessModeChange(mode, e.target.checked)}
                  className="w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                />
                <div>
                  <span className="text-sm font-medium text-gray-700 group-hover:text-gray-900">
                    {mode === 'web' ? 'Web Portal' : 'Mobile App'}
                  </span>
                  <p className="text-xs text-gray-400">
                    {mode === 'web' ? 'Access via browser' : 'Access via mobile application'}
                  </p>
                </div>
              </label>
            ))}
          </div>
          {errors.accessModes && <p className="text-xs text-red-600 mt-2">{errors.accessModes.message}</p>}
        </div>

        {/* Payment Terms */}
        <div className="bg-gray-50 border border-gray-200 rounded-xl p-5">
          <label className="block text-sm font-semibold text-gray-800 mb-3">Payment Terms *</label>
          <select
            {...register('paymentTerms')}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
          >
            <option value="advance">Advance Payment</option>
            <option value="net_15">Net 15 Days</option>
            <option value="net_30">Net 30 Days</option>
            <option value="net_45">Net 45 Days</option>
            <option value="net_60">Net 60 Days</option>
          </select>
          {errors.paymentTerms && <p className="text-xs text-red-600 mt-2">{errors.paymentTerms.message}</p>}
          <p className="text-xs text-gray-400 mt-2">Payment due period after invoice generation. This creates the invoice setting for this client.</p>
        </div>
      </div>

      {/* Order Approval — always on, shown as info */}
      <div className="flex items-start gap-3 px-4 py-3 bg-green-50 border border-green-200 rounded-xl">
        <div className="mt-0.5 w-4 h-4 rounded-full bg-green-500 flex items-center justify-center shrink-0">
          <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <div>
          <p className="text-sm font-medium text-green-800">Order Approval is enabled</p>
          <p className="text-xs text-green-600 mt-0.5">All orders placed by this customer will require approval before processing.</p>
        </div>
      </div>
    </div>
  )
}
