import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useEffect } from 'react'

const settingsSchema = z.object({
  accessModes: z.array(z.enum(['web', 'mobile'])).min(1, 'Select at least one access mode'),
  paymentTerms: z.enum(['net_15', 'net_30', 'net_45', 'advance']),
  approvalRequired: z.boolean(),
  maxOrderValue: z.number().min(1, 'Max order value must be positive'),
  autoApprovalLimit: z.number().min(0, 'Auto approval limit must be non-negative'),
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
      accessModes: ['web'],
      paymentTerms: 'net_30',
      approvalRequired: true,
      maxOrderValue: 1000000,
      autoApprovalLimit: 50000,
      ...data.settings
    }
  })

  const watchedData = watch()

  useEffect(() => {
    onUpdate(watchedData, 'settings')
  }, [watchedData, onUpdate])

  const handleAccessModeChange = (mode: 'web' | 'mobile', checked: boolean) => {
    const currentModes = watchedData.accessModes || []
    if (checked) {
      setValue('accessModes', [...currentModes, mode])
    } else {
      setValue('accessModes', currentModes.filter(m => m !== mode))
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Settings Configuration</h2>
        <p className="text-gray-600 mb-6">Configure customer preferences and limits</p>
      </div>

      <div className="space-y-6">
        {/* Access Modes */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-3">Access Modes *</label>
          <div className="space-y-2">
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={watchedData.accessModes?.includes('web') || false}
                onChange={(e) => handleAccessModeChange('web', e.target.checked)}
                className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
              />
              <span className="ml-2 text-sm text-gray-700">Web Portal</span>
            </label>
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={watchedData.accessModes?.includes('mobile') || false}
                onChange={(e) => handleAccessModeChange('mobile', e.target.checked)}
                className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
              />
              <span className="ml-2 text-sm text-gray-700">Mobile App</span>
            </label>
          </div>
          {errors.accessModes && <p className="text-sm text-red-600 mt-1">{errors.accessModes.message}</p>}
        </div>

        {/* Payment Terms */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Payment Terms *</label>
          <select
            {...register('paymentTerms')}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
          >
            <option value="advance">Advance Payment</option>
            <option value="net_15">Net 15 Days</option>
            <option value="net_30">Net 30 Days</option>
            <option value="net_45">Net 45 Days</option>
          </select>
          {errors.paymentTerms && <p className="text-sm text-red-600 mt-1">{errors.paymentTerms.message}</p>}
        </div>

        {/* Approval Settings */}
        <div>
          <label className="flex items-center">
            <input
              {...register('approvalRequired')}
              type="checkbox"
              className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
            />
            <span className="ml-2 text-sm font-medium text-gray-700">Require approval for orders</span>
          </label>
        </div>

        {/* Order Limits */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Max Order Value (₹) *</label>
            <input
              {...register('maxOrderValue', { valueAsNumber: true })}
              type="number"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              placeholder="1000000"
            />
            {errors.maxOrderValue && <p className="text-sm text-red-600 mt-1">{errors.maxOrderValue.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Auto Approval Limit (₹) *</label>
            <input
              {...register('autoApprovalLimit', { valueAsNumber: true })}
              type="number"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              placeholder="50000"
            />
            {errors.autoApprovalLimit && <p className="text-sm text-red-600 mt-1">{errors.autoApprovalLimit.message}</p>}
            <p className="text-xs text-gray-500 mt-1">Orders below this amount will be auto-approved</p>
          </div>
        </div>
      </div>

      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
        <p className="text-sm text-yellow-800">
          <strong>Note:</strong> These settings can be modified later from the customer management panel.
        </p>
      </div>
    </div>
  )
}