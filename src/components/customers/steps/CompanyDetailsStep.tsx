import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useEffect, useState, useRef } from 'react'
import { customersApi } from '@/services/api'
import { Building2, GitBranch, Upload, X, Loader2 } from 'lucide-react'

const GST_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;

const companySchema = z.object({
  companyName: z.string().min(1, 'Company name is required'),
  clientHandle: z.string().regex(/^[a-z0-9-]+$/, 'Only lowercase letters, numbers, and hyphens allowed').or(z.literal('')).optional(),
  gstNumber: z.string().min(1, 'GST number is required').regex(GST_REGEX, 'Invalid GST format (e.g. 22AAAAA0000A1Z5)'),
  panNumber: z.string().min(1, 'PAN number is required').regex(PAN_REGEX, 'Invalid PAN format (e.g. AAAAA0000A)'),
  primaryContact: z.string().min(1, 'Primary contact is required'),
  email: z.string().email('Invalid email'),
  phone: z.string().regex(/^[0-9]{10}$/, 'Phone must be exactly 10 digits'),
  alternatePhone: z.string().regex(/^[0-9]{10}$/, 'Alternate phone must be exactly 10 digits').or(z.literal('')).optional(),
})

type CompanyFormData = z.infer<typeof companySchema>

interface CompanyDetailsStepProps {
  data: any
  onUpdate: (data: any, key: string) => void
  savedCustomerId?: string | null
}

export default function CompanyDetailsStep({ data, onUpdate, savedCustomerId }: CompanyDetailsStepProps) {
  const { register, formState: { errors }, watch, reset, setValue } = useForm<CompanyFormData>({
    resolver: zodResolver(companySchema)
  })

  const [logoPreview, setLogoPreview] = useState<string | null>(data.companyDetails?.logoUrl || null)
  const [logoUploading, setLogoUploading] = useState(false)
  const [logoError, setLogoError] = useState('')
  const logoInputRef = useRef<HTMLInputElement>(null)
  // Track logo state in refs so logo handlers always read the latest values
  const logoUrlRef = useRef<string | null | undefined>(data.companyDetails?.logoUrl ?? null)
  const pendingLogoFileRef = useRef<File | undefined>(undefined)

  const [customerType, setCustomerType] = useState<'main_admin' | 'branch' | ''>(
    data.companyDetails?.customerType || ''
  )
  const isTypeLocked = !!data.companyDetails?.customerType
  const [parentCustomerId, setParentCustomerId] = useState<string>(
    data.companyDetails?.parentCustomerId || ''
  )
  const [mainClients, setMainClients] = useState<{ _id: string; companyName: string }[]>([])

  useEffect(() => {
    customersApi.getAll({ limit: 500, customerType: 'main_admin' })
      .then(r => { const d = r.data as any; setMainClients(d?.customers || d?.data?.customers || []) })
      .catch(() => setMainClients([]))
  }, [])

  // Sync form + refs when data loads (edit mode)
  useEffect(() => {
    if (data.companyDetails?.companyName) {
      reset({
        companyName: data.companyDetails.companyName,
        clientHandle: data.companyDetails.clientHandle || '',
        gstNumber: data.companyDetails.gstNumber || '',
        panNumber: data.companyDetails.panNumber || '',
        primaryContact: data.companyDetails.contactDetails?.primaryContact || '',
        email: data.companyDetails.contactDetails?.email || '',
        phone: data.companyDetails.contactDetails?.phone || '',
        alternatePhone: data.companyDetails.contactDetails?.alternatePhone || ''
      })
    }
    if (data.companyDetails?.logoUrl) {
      setLogoPreview(data.companyDetails.logoUrl)
      logoUrlRef.current = data.companyDetails.logoUrl
    }
  }, [data.companyDetails, reset])

  // watchedData and buildCurrentDetails must be declared BEFORE handleLogoSelect
  const watchedData = watch()

  // Build full companyDetails from current RHF state + refs.
  // Used by logo handlers to avoid spreading stale data.companyDetails prop.
  const buildCurrentDetails = () => ({
    companyName: watchedData.companyName,
    clientHandle: watchedData.clientHandle || undefined,
    gstNumber: watchedData.gstNumber,
    panNumber: watchedData.panNumber,
    customerType,
    parentCustomerId: customerType === 'branch' ? parentCustomerId : null,
    contactDetails: {
      primaryContact: watchedData.primaryContact,
      email: watchedData.email,
      phone: watchedData.phone,
      alternatePhone: watchedData.alternatePhone
    },
    logoUrl: logoUrlRef.current ?? undefined,
    _pendingLogoFile: pendingLogoFileRef.current
  })

  const handleLogoSelect = async (file: File) => {
    setLogoError('')
    const preview = URL.createObjectURL(file)
    setLogoPreview(preview)
    if (savedCustomerId) {
      setLogoUploading(true)
      try {
        const res = await customersApi.uploadLogo(savedCustomerId, file)
        const logoUrl = res.data?.logoUrl
        logoUrlRef.current = logoUrl
        pendingLogoFileRef.current = undefined
        onUpdate({ ...buildCurrentDetails(), logoUrl, _pendingLogoFile: undefined }, 'companyDetails')
      } catch {
        setLogoError('Logo upload failed. Please try again.')
        setLogoPreview(logoUrlRef.current || null)
      } finally {
        setLogoUploading(false)
      }
    } else {
      pendingLogoFileRef.current = file
      logoUrlRef.current = undefined
      onUpdate({ ...buildCurrentDetails(), _pendingLogoFile: file, logoUrl: undefined }, 'companyDetails')
    }
  }

  // Sync all form fields + logo refs to parent state on any field change
  useEffect(() => {
    if (!customerType) return
    onUpdate({
      companyName: watchedData.companyName,
      clientHandle: watchedData.clientHandle || undefined,
      logoUrl: logoUrlRef.current ?? undefined,
      _pendingLogoFile: pendingLogoFileRef.current,
      gstNumber: watchedData.gstNumber,
      panNumber: watchedData.panNumber,
      customerType,
      parentCustomerId: customerType === 'branch' ? parentCustomerId : null,
      contactDetails: {
        primaryContact: watchedData.primaryContact,
        email: watchedData.email,
        phone: watchedData.phone,
        alternatePhone: watchedData.alternatePhone
      }
    }, 'companyDetails')
  }, [
    watchedData.companyName, watchedData.clientHandle, watchedData.gstNumber, watchedData.panNumber,
    watchedData.primaryContact, watchedData.email, watchedData.phone,
    watchedData.alternatePhone, customerType, parentCustomerId
  ])

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-1">Company Details</h2>
        <p className="text-sm text-gray-500">Enter the basic company information to get started.</p>
      </div>

      {/* Customer Type */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-3">Customer Type *</label>
        {isTypeLocked ? (
          <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg border text-sm font-medium ${
            customerType === 'main_admin'
              ? 'bg-purple-50 border-purple-200 text-purple-800'
              : 'bg-blue-50 border-blue-200 text-blue-800'
          }`}>
            {customerType === 'main_admin' ? <Building2 className="h-4 w-4" /> : <GitBranch className="h-4 w-4" />}
            {customerType === 'main_admin' ? 'Main Client (Headquarters)' : 'Branch'}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 max-w-xl">
            {[
              {
                value: 'main_admin' as const,
                label: 'Main Client',
                sub: 'The headquarters of the company',
                icon: Building2,
                color: 'purple'
              },
              {
                value: 'branch' as const,
                label: 'Branch',
                sub: 'A store, retail shop or franchise',
                icon: GitBranch,
                color: 'blue'
              }
            ].map(opt => {
              const Icon = opt.icon
              const selected = customerType === opt.value
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => { setCustomerType(opt.value); if (opt.value === 'main_admin') setParentCustomerId('') }}
                  className={`flex items-start gap-3 p-4 rounded-xl border-2 text-left transition-all ${
                    selected
                      ? opt.color === 'purple'
                        ? 'border-purple-500 bg-purple-50'
                        : 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 bg-white hover:border-gray-300'
                  }`}
                >
                  <div className={`mt-0.5 p-1.5 rounded-lg ${
                    selected
                      ? opt.color === 'purple' ? 'bg-purple-100' : 'bg-blue-100'
                      : 'bg-gray-100'
                  }`}>
                    <Icon className={`h-4 w-4 ${
                      selected
                        ? opt.color === 'purple' ? 'text-purple-600' : 'text-blue-600'
                        : 'text-gray-500'
                    }`} />
                  </div>
                  <div>
                    <p className={`text-sm font-semibold ${selected ? (opt.color === 'purple' ? 'text-purple-900' : 'text-blue-900') : 'text-gray-800'}`}>
                      {opt.label}
                    </p>
                    <p className="text-xs text-gray-500 mt-0.5">{opt.sub}</p>
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* Parent client selector */}
      {customerType === 'branch' && (
        <div className="max-w-md">
          <label className="block text-sm font-medium text-gray-700 mb-2">Parent Main Client *</label>
          <select
            value={parentCustomerId}
            onChange={e => setParentCustomerId(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
          >
            <option value="">— Select Main Client —</option>
            {mainClients.map(c => (
              <option key={c._id} value={c._id}>{c.companyName}</option>
            ))}
          </select>
          {!parentCustomerId && (
            <p className="text-xs text-amber-600 mt-1">A parent main client must be selected for a branch.</p>
          )}
        </div>
      )}

      {/* Company fields */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-1">Company Name *</label>
          <input
            {...register('companyName')}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
            placeholder="Enter company name"
          />
          {errors.companyName && <p className="text-xs text-red-600 mt-1">{errors.companyName.message}</p>}
        </div>

        {customerType === 'main_admin' && (
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Client Handle *</label>
            <div className="flex items-center">
              <span className="px-3 py-2 bg-gray-100 border border-r-0 border-gray-300 rounded-l-lg text-sm text-gray-500 select-none">portal/</span>
              <input
                {...register('clientHandle')}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-r-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
                placeholder="e.g. hdfc-bank"
                onChange={e => setValue('clientHandle', e.target.value.toLowerCase(), { shouldValidate: true })}
              />
            </div>
            <p className="text-xs text-gray-400 mt-1">Used in the web portal URL: <span className="font-mono">/{'{'}handle{'}'}/home</span>. Lowercase letters, numbers, hyphens only.</p>
            {errors.clientHandle && <p className="text-xs text-red-600 mt-1">{errors.clientHandle.message}</p>}
          </div>
        )}

        {customerType === 'main_admin' && (
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Client Logo</label>
            <div className="flex items-center gap-4">
              {logoPreview ? (
                <div className="relative w-20 h-20 rounded-lg border border-gray-200 overflow-hidden bg-gray-50 flex items-center justify-center">
                  <img src={logoPreview} alt="Logo" className="w-full h-full object-contain p-1" />
                  {!logoUploading && (
                    <button
                      type="button"
                      onClick={() => {
                        setLogoPreview(null)
                        logoUrlRef.current = null
                        pendingLogoFileRef.current = undefined
                        onUpdate({ ...buildCurrentDetails(), logoUrl: null, _pendingLogoFile: undefined }, 'companyDetails')
                      }}
                      className="absolute top-0.5 right-0.5 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                  {logoUploading && (
                    <div className="absolute inset-0 bg-white/70 flex items-center justify-center">
                      <Loader2 className="w-5 h-5 text-primary-600 animate-spin" />
                    </div>
                  )}
                </div>
              ) : (
                <label
                  htmlFor="logo-upload"
                  className="flex flex-col items-center justify-center w-20 h-20 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-primary-400 hover:bg-primary-50 transition-colors"
                >
                  <Upload className="w-5 h-5 text-gray-400" />
                  <span className="text-[10px] text-gray-400 mt-1">Upload</span>
                </label>
              )}
              <div>
                <input
                  id="logo-upload"
                  ref={logoInputRef}
                  type="file"
                  accept=".jpg,.jpeg,.png,.svg,.webp"
                  className="hidden"
                  onChange={e => { const f = e.target.files?.[0]; if (f) handleLogoSelect(f); e.target.value = '' }}
                />
                {logoPreview && !logoUploading && (
                  <button type="button" onClick={() => logoInputRef.current?.click()} className="text-xs text-primary-600 hover:underline">
                    Change logo
                  </button>
                )}
                <p className="text-xs text-gray-400 mt-1">PNG, JPG, SVG, WebP. Shown on the web portal nav bar.</p>
                {logoError && <p className="text-xs text-red-600 mt-1">{logoError}</p>}
              </div>
            </div>
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">GST Number *</label>
          <input
            {...register('gstNumber')}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm uppercase"
            placeholder="22AAAAA0000A1Z5"
          />
          {errors.gstNumber && <p className="text-xs text-red-600 mt-1">{errors.gstNumber.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">PAN Number *</label>
          <input
            {...register('panNumber')}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm uppercase"
            placeholder="AAAAA0000A"
          />
          {errors.panNumber && <p className="text-xs text-red-600 mt-1">{errors.panNumber.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Primary Contact *</label>
          <input
            {...register('primaryContact')}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
            placeholder="Contact person name"
          />
          {errors.primaryContact && <p className="text-xs text-red-600 mt-1">{errors.primaryContact.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
          <input
            {...register('email')}
            type="email"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
            placeholder="company@example.com"
          />
          {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Phone *</label>
          <input
            {...register('phone')}
            maxLength={10}
            inputMode="numeric"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
            placeholder="9876543210"
          />
          {errors.phone && <p className="text-xs text-red-600 mt-1">{errors.phone.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Alternate Phone</label>
          <input
            {...register('alternatePhone')}
            maxLength={10}
            inputMode="numeric"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
            placeholder="9876543211"
          />
        </div>
      </div>
    </div>
  )
}
