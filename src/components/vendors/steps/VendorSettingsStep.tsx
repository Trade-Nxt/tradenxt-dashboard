import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useEffect, useState } from 'react'
import { customersApi } from '@/services/api'

const schema = z.object({
  paymentTerms: z.enum(['advance', 'immediate', 'net_15', 'net_30', 'net_45', 'net_60', 'not_decided']),
  creditDays: z.number(),
  isActive: z.boolean(),
  portalAccess: z.boolean(),
})

type FormData = z.infer<typeof schema>

const PAYMENT_TERMS_DAYS: Record<string, number> = {
  advance: 0, immediate: 0, net_15: 15, net_30: 30, net_45: 45, net_60: 60, not_decided: 0,
}

const DAYS_OF_WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

interface Client { _id: string; companyName: string; isActive?: boolean; byvEnabled?: boolean }

interface Props {
  data: any
  onUpdate: (data: any, key: string) => void
  isEditMode?: boolean
}

const PAYMENT_TERMS_LABELS: Record<string, string> = {
  advance: 'Immediate Payment',
  immediate: 'Immediate Payment',
  net_15: 'Net 15 Days',
  net_30: 'Net 30 Days',
  net_45: 'Net 45 Days',
  net_60: 'Net 60 Days',
  not_decided: 'Not yet decided',
}

export default function VendorSettingsStep({ data, onUpdate, isEditMode }: Props) {
  const { register, watch, setValue } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      paymentTerms: 'net_30',
      creditDays: 30,
      isActive: true,
      portalAccess: true,
      ...data.settings,
    }
  })

  const [clients, setClients] = useState<Client[]>([])
  const [activeClients, setActiveClients] = useState<Client[]>([])
  const [ownerClientId, setOwnerClientId] = useState<string>(data.ownerClientId || '')
  const [clientByvEnabled, setClientByvEnabled] = useState<boolean | null>(null)

  const preferredDays: string[] = data.settings?.preferredDeliveryDays || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']
  const watchedData = watch()

  useEffect(() => {
    customersApi.getAll({ limit: 500, customerType: 'main_admin' })
      .then(r => {
        const all = (r.data?.customers || r.data?.data?.customers || []).map((c: any) => ({
          ...c,
          byvEnabled: !!c.settings?.byvEnabled,
        }))
        setClients(all)
        setActiveClients(all.filter((c: Client & { isActive?: boolean }) => c.isActive !== false))
      })
      .catch(() => { setClients([]); setActiveClients([]) })
  }, [])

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
    }, 'settings')
  }, [watchedData.paymentTerms, watchedData.creditDays, watchedData.isActive, watchedData.portalAccess])

  useEffect(() => {
    const isClient = !!ownerClientId
    onUpdate(isClient ? 'client' : 'tradenxt', 'ownerType')
    onUpdate(ownerClientId, 'ownerClientId')
    // Update BYV status for selected client
    if (ownerClientId) {
      const selected = clients.find(c => c._id === ownerClientId)
      setClientByvEnabled(selected?.byvEnabled ?? null)
    } else {
      setClientByvEnabled(null)
    }
  }, [ownerClientId, clients])

  const handleDayToggle = (day: string, checked: boolean) => {
    const updated = checked ? [...preferredDays, day] : preferredDays.filter(d => d !== day)
    onUpdate({
      paymentTerms: watchedData.paymentTerms,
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
        {/* Client Assignment */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Client <span className="text-red-500">*</span>
          </label>
          <p className="text-xs text-gray-500 mb-2">Select the client this vendor exclusively works for.</p>
          <select
            value={ownerClientId}
            onChange={e => setOwnerClientId(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
          >
            <option value="">-- Select a Client --</option>
            {activeClients.map(c => (
              <option key={c._id} value={c._id}>{c.companyName}</option>
            ))}
          </select>
          {ownerClientId ? (
            <div className="mt-2 space-y-2">
              <div className="bg-gray-50 border border-gray-200 rounded px-3 py-2">
                <p className="text-xs text-gray-500">Username will be generated as:</p>
                <p className="text-sm font-mono font-semibold text-gray-800 mt-0.5">
                  {clients.find(c => c._id === ownerClientId)?.companyName
                    .split(' ')[0].toLowerCase().replace(/[^a-z0-9]/g, '')}-ven####
                </p>
                <p className="text-xs text-gray-400 mt-0.5">(#### = sequential number assigned on creation)</p>
              </div>
              {clientByvEnabled === true && (
                <div className="bg-purple-50 border border-purple-200 rounded px-3 py-2">
                  <p className="text-sm text-purple-800 font-medium">BYV Enabled Client</p>
                  <p className="text-xs text-purple-600 mt-0.5">This vendor will be <strong>read-only</strong> on admin dashboard and managed by the client's central admin.</p>
                </div>
              )}
              {clientByvEnabled === false && (
                <div className="bg-blue-50 border border-blue-200 rounded px-3 py-2">
                  <p className="text-sm text-blue-800 font-medium">BYV Not Enabled</p>
                  <p className="text-xs text-blue-600 mt-0.5">This vendor will be managed by TradeNXT ™ admin (feature-enabled for client).</p>
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-amber-600 mt-1">A client must be selected for this vendor</p>
          )}
        </div>

        {/* Payment Terms */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Payment Terms *</label>
          {isEditMode ? (
            <>
              <p className="w-full px-3 py-2 border border-gray-200 rounded-lg bg-gray-50 text-gray-700 text-sm">
                {PAYMENT_TERMS_LABELS[watchedData.paymentTerms] || watchedData.paymentTerms}
              </p>
              <p className="text-xs text-gray-500 mt-1">Payment terms can only be changed from the <strong>Invoice Settings</strong> page.</p>
            </>
          ) : (
            <>
              <select {...register('paymentTerms')} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500">
                <option value="immediate">Immediate Payment</option>
                <option value="net_15">Net 15 Days</option>
                <option value="net_30">Net 30 Days</option>
                <option value="net_45">Net 45 Days</option>
                <option value="net_60">Net 60 Days</option>
                <option value="not_decided">Not yet decided</option>
              </select>
              {watchedData.paymentTerms === 'not_decided' && (
                <p className="mt-2 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded px-3 py-2">
                  ⚠️ This vendor cannot be used for order routing or invoicing until invoice settings are configured in <strong>Invoice Settings</strong> page.
                </p>
              )}
            </>
          )}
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
