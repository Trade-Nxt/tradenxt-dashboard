import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useEffect, useState, useRef } from 'react'
import { vendorsApi } from '@/services/api'
import { Upload, X, Loader2, Plus } from 'lucide-react'

const schema = z.object({
  companyName: z.string().min(1, 'Company name is required'),
  vendorHandle: z.string().min(1, 'Vendor handle is required').regex(/^[a-z0-9-]+$/, 'Only lowercase letters, numbers, and hyphens allowed'),
  brandName: z.string().optional(),
  gstNumber: z.string().regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, 'Invalid GST format (e.g. 22AAAAA0000A1Z5)'),
  panNumber: z.string().regex(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, 'Invalid PAN format (e.g. AAAAA0000A)'),
  msmeNumber: z.string().optional(),
  distributorBrands: z.array(z.string().min(1)).min(1, 'At least one distributor / channel partner is required'),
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
  savedVendorId?: string | null
}

export default function VendorCompanyDetailsStep({ data, onUpdate, savedVendorId }: Props) {
  const [brandInput, setBrandInput] = useState('')
  const [isMsmeCertified, setIsMsmeCertified] = useState<boolean | null>(
    data.companyDetails?.msmeNumber ? true : data.companyDetails?.isMsmeCertified === false ? false : null
  )

  const { register, formState: { errors }, watch, reset, setValue, getValues } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { distributorBrands: [] }
  })

  const [logoPreview, setLogoPreview] = useState<string | null>(data.companyDetails?.logoUrl || null)
  const [logoUploading, setLogoUploading] = useState(false)
  const [logoError, setLogoError] = useState('')
  const logoInputRef = useRef<HTMLInputElement>(null)
  const logoUrlRef = useRef<string | null | undefined>(data.companyDetails?.logoUrl ?? null)
  const pendingLogoFileRef = useRef<File | undefined>(undefined)

  // Sync form + refs when data loads (edit mode)
  useEffect(() => {
    if (data.companyDetails?.companyName) {
      if (data.companyDetails.msmeNumber) setIsMsmeCertified(true)
      else if (data.companyDetails.isMsmeCertified === false) setIsMsmeCertified(false)
      reset({
        companyName: data.companyDetails.companyName,
        vendorHandle: data.companyDetails.vendorHandle || '',
        brandName: data.companyDetails.brandName || '',
        gstNumber: data.companyDetails.gstNumber || '',
        panNumber: data.companyDetails.panNumber || '',
        msmeNumber: data.companyDetails.msmeNumber || '',
        distributorBrands: data.companyDetails.distributorBrands || [],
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

  // watchedData and buildCurrentDetails declared before handleLogoSelect
  const watchedData = watch()

  const buildCurrentDetails = () => ({
    companyName: watchedData.companyName,
    vendorHandle: watchedData.vendorHandle || undefined,
    brandName: watchedData.brandName || null,
    gstNumber: watchedData.gstNumber,
    panNumber: watchedData.panNumber,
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
    setLogoPreview(URL.createObjectURL(file))
    if (savedVendorId) {
      setLogoUploading(true)
      try {
        const res = await vendorsApi.uploadLogo(savedVendorId, file)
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

  useEffect(() => {
    if (!watchedData.companyName) return
    onUpdate({
      companyName: watchedData.companyName,
      vendorHandle: watchedData.vendorHandle || undefined,
      brandName: watchedData.brandName || null,
      gstNumber: watchedData.gstNumber,
      panNumber: watchedData.panNumber,
      logoUrl: logoUrlRef.current ?? undefined,
      _pendingLogoFile: pendingLogoFileRef.current,
      isMsmeCertified,
      msmeNumber: isMsmeCertified ? (watchedData.msmeNumber || null) : null,
      distributorBrands: watchedData.distributorBrands || [],
      contactDetails: {
        primaryContact: watchedData.primaryContact,
        email: watchedData.email,
        phone: watchedData.phone,
        alternatePhone: watchedData.alternatePhone
      }
    }, 'companyDetails')
  }, [watchedData.companyName, watchedData.vendorHandle, watchedData.brandName, watchedData.gstNumber, watchedData.panNumber, watchedData.msmeNumber, isMsmeCertified, watchedData.distributorBrands, watchedData.primaryContact, watchedData.email, watchedData.phone, watchedData.alternatePhone])

  const handleMsmeToggle = (value: boolean) => {
    setIsMsmeCertified(value)
    if (!value) setValue('msmeNumber', '')
  }

  const addBrand = () => {
    const trimmed = brandInput.trim()
    if (!trimmed) return
    const current = getValues('distributorBrands') || []
    if (current.includes(trimmed)) return
    setValue('distributorBrands', [...current, trimmed], { shouldValidate: true })
    setBrandInput('')
  }

  const removeBrand = (index: number) => {
    const current = getValues('distributorBrands') || []
    setValue('distributorBrands', current.filter((_, i) => i !== index), { shouldValidate: true })
  }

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
          <label className="block text-sm font-medium text-gray-700 mb-2">Vendor Handle *</label>
          <div className="flex items-center">
            <span className="px-3 py-2 bg-gray-100 border border-r-0 border-gray-300 rounded-l-lg text-sm text-gray-500 select-none">portal/</span>
            <input
              {...register('vendorHandle')}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-r-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
              placeholder="e.g. acme-supplies"
              onChange={e => setValue('vendorHandle', e.target.value.toLowerCase(), { shouldValidate: true })}
            />
          </div>
          <p className="text-xs text-gray-400 mt-1">Used in the vendor portal URL: <span className="font-mono">/{'{'}handle{'}'}/dashboard</span>. Lowercase letters, numbers, hyphens only.</p>
          {errors.vendorHandle && <p className="text-sm text-red-600 mt-1">{errors.vendorHandle.message}</p>}
        </div>

        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-2">Vendor Logo</label>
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
              <label htmlFor="vendor-logo-upload" className="flex flex-col items-center justify-center w-20 h-20 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-primary-400 hover:bg-primary-50 transition-colors">
                <Upload className="w-5 h-5 text-gray-400" />
                <span className="text-[10px] text-gray-400 mt-1">Upload</span>
              </label>
            )}
            <div>
              <input
                id="vendor-logo-upload"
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
              <p className="text-xs text-gray-400 mt-1">PNG, JPG, SVG, WebP. Shown on the vendor portal nav bar.</p>
              {logoError && <p className="text-xs text-red-600 mt-1">{logoError}</p>}
            </div>
          </div>
        </div>

        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-2">Brand Name</label>
          <input {...register('brandName')} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500" placeholder="Enter brand or trade name (if different from business name)" />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">GST Number *</label>
          <input {...register('gstNumber')} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500" placeholder="22AAAAA0000A1Z5" />
          {errors.gstNumber && <p className="text-sm text-red-600 mt-1">{errors.gstNumber.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">PAN Number *</label>
          <input {...register('panNumber')} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500" placeholder="AAAAA0000A" />
          {errors.panNumber && <p className="text-sm text-red-600 mt-1">{errors.panNumber.message}</p>}
        </div>

        {/* MSME Certification */}
        <div className="md:col-span-2 space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Is the vendor MSME certified? *</label>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => handleMsmeToggle(true)}
                className={`px-5 py-2 rounded-lg border text-sm font-medium transition-colors ${
                  isMsmeCertified === true
                    ? 'bg-primary-600 border-primary-600 text-white'
                    : 'bg-white border-gray-300 text-gray-700 hover:border-primary-400'
                }`}
              >
                Yes
              </button>
              <button
                type="button"
                onClick={() => handleMsmeToggle(false)}
                className={`px-5 py-2 rounded-lg border text-sm font-medium transition-colors ${
                  isMsmeCertified === false
                    ? 'bg-gray-700 border-gray-700 text-white'
                    : 'bg-white border-gray-300 text-gray-700 hover:border-gray-400'
                }`}
              >
                No
              </button>
            </div>
            {isMsmeCertified === null && (
              <p className="text-sm text-gray-500 mt-1">Please select Yes or No</p>
            )}
          </div>

          {isMsmeCertified === true && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">MSME Number *</label>
              <input
                {...register('msmeNumber')}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                placeholder="UDYAM-XX-00-0000000"
              />
              {errors.msmeNumber && <p className="text-sm text-red-600 mt-1">{errors.msmeNumber.message}</p>}
            </div>
          )}
        </div>

        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-2">Distributor / Channel Partner *</label>
          <div className="flex gap-2 mb-2">
            <input
              value={brandInput}
              onChange={e => setBrandInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addBrand() } }}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              placeholder="Type a distributor or channel partner name and press Enter or Add"
            />
            <button type="button" onClick={addBrand} className="flex items-center gap-1 px-3 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 text-sm font-medium">
              <Plus className="h-4 w-4" /> Add
            </button>
          </div>
          {watchedData.distributorBrands && watchedData.distributorBrands.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-2">
              {watchedData.distributorBrands.map((brand, i) => (
                <span key={i} className="flex items-center gap-1 bg-primary-50 border border-primary-200 text-primary-800 text-sm px-3 py-1 rounded-full">
                  {brand}
                  <button type="button" onClick={() => removeBrand(i)} className="ml-1 text-primary-500 hover:text-red-500">
                    <X className="h-3.5 w-3.5" />
                  </button>
                </span>
              ))}
            </div>
          )}
          {errors.distributorBrands && <p className="text-sm text-red-600 mt-1">{errors.distributorBrands.message as string}</p>}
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
