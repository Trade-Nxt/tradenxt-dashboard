import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useEffect } from 'react'

const schema = z.object({
  creditDays: z.number().min(0).max(120),
  isActive: z.boolean(),
  portalAccess: z.boolean(),
})

type FormData = z.infer<typeof schema>

const DAYS_OF_WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

interface Props {
  data: any
  onUpdate: (data: any, key: string) => void
  isEditMode?: boolean
}

export default function VendorSettingsStep({ data, onUpdate, isEditMode }: Props) {
  const { register, watch } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      creditDays: data.settings?.creditDays ?? 30,
      isActive: data.settings?.isActive !== false,
      portalAccess: data.settings?.portalAccess !== false,
    }
  })

  const preferredDays: string[] = data.settings?.preferredDeliveryDays || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']
  const watchedData = watch()

  useEffect(() => {
    onUpdate({
      creditDays: watchedData.creditDays,
      preferredDeliveryDays: preferredDays,
      isActive: watchedData.isActive,
      portalAccess: watchedData.portalAccess,
    }, 'settings')
  }, [watchedData.creditDays, watchedData.isActive, watchedData.portalAccess])

  const handleDayToggle = (day: string, checked: boolean) => {
    const updated = checked ? [...preferredDays, day] : preferredDays.filter(d => d !== day)
    onUpdate({
      creditDays: watchedData.creditDays,
      preferredDeliveryDays: updated,
      isActive: watchedData.isActive,
      portalAccess: watchedData.portalAccess,
    }, 'settings')
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Settings & Portal Access</h2>
        <p className="text-gray-600 mb-6">Configure vendor preferences and portal access</p>
      </div>

      <div className="space-y-6">
        {/* Credit Days */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Credit Days</label>
          <input
            {...register('creditDays', { valueAsNumber: true })}
            type="number"
            min={0}
            max={120}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
          />
          <p className="text-xs text-gray-500 mt-1">Number of days credit extended to/from this vendor</p>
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
              <p className="text-xs text-gray-500">Enable vendor portal login via username &amp; password</p>
            </div>
            <input
              {...register('portalAccess')}
              type="checkbox"
              className="rounded border-gray-300 text-primary-600 focus:ring-primary-500 h-5 w-5"
            />
          </label>
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <p className="text-sm text-blue-800">
          <strong>Note:</strong> A vendor username will be auto-generated on creation based on the selected type. You can set the password from <strong>Vendor Configurations</strong> after the vendor is created. Passwords cannot be changed for 90 days once set.
        </p>
      </div>
    </div>
  )
}
