import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, Save } from 'lucide-react'
import { useNotification } from '@/hooks/useNotification'
import { vendorsApi } from '@/services/api'
import VendorCompanyDetailsStep from '@/components/vendors/steps/VendorCompanyDetailsStep'
import VendorBankDetailsStep from '@/components/vendors/steps/VendorBankDetailsStep'
import VendorAddressStep from '@/components/vendors/steps/VendorAddressStep'
import VendorDocumentsStep from '@/components/vendors/steps/VendorDocumentsStep'
import VendorSettingsStep from '@/components/vendors/steps/VendorSettingsStep'

interface VendorData {
  companyDetails: {
    companyName?: string
    vendorHandle?: string
    logoUrl?: string | null
    _pendingLogoFile?: File
    brandName?: string
    gstNumber?: string
    panNumber?: string
    msmeNumber?: string
    isMsmeCertified?: boolean | null
    distributorBrands?: string[]
    contactDetails?: {
      primaryContact?: string
      email?: string
      phone?: string
      alternatePhone?: string
    }
  }
  bankDetails: {
    accountNumber?: string
    ifscCode?: string
    bankName?: string
    accountHolderName?: string
    branch?: string
    accountType?: string
  }
  addresses: {
    registered?: { street?: string; city?: string; state?: string; pincode?: string; country?: string }
    warehouse?: { street?: string; city?: string; state?: string; pincode?: string; country?: string }
  }
  categories: any[]
  documents: any[]
  settings: {
    paymentTerms?: string
    creditDays?: number
    preferredDeliveryDays?: string[]
    isActive?: boolean
    portalAccess?: boolean
    password?: string
  }
}

const STEPS = [
  { id: 1, name: 'Company Details', component: VendorCompanyDetailsStep },
  { id: 2, name: 'Bank Details', component: VendorBankDetailsStep },
  { id: 3, name: 'Address', component: VendorAddressStep },
  { id: 4, name: 'Documents', component: VendorDocumentsStep },
  { id: 5, name: 'Settings & Portal', component: VendorSettingsStep },
]

const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/
const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/
const PINCODE_REGEX = /^[1-9][0-9]{5}$/

export default function CreateVendorPage() {
  const { notify, NotificationBanner } = useNotification()
  const navigate = useNavigate()
  const { id } = useParams()
  const isEditMode = !!id
  const [currentStep, setCurrentStep] = useState(1)
  const [isSaving, setIsSaving] = useState(false)
  const [isLoadingData, setIsLoadingData] = useState(isEditMode)
  const [stepError, setStepError] = useState('')
  const [savedVendorId, setSavedVendorId] = useState<string | null>(id || null)

  const [vendorData, setVendorData] = useState<VendorData>({
    companyDetails: {},
    bankDetails: {},
    addresses: {},
    categories: [],
    documents: [],
    settings: { paymentTerms: 'net_30', creditDays: 30, preferredDeliveryDays: ['Mon','Tue','Wed','Thu','Fri'], isActive: true, portalAccess: true },
  })
  // Note: Categories step removed — vendor mapping with all categories is auto-created on backend

  useEffect(() => {
    if (isEditMode && id) fetchVendorData(id)
  }, [isEditMode, id])

  const normalizePaymentTerms = (raw: string | undefined): string => {
    if (!raw) return 'net_30'
    const lower = raw.toLowerCase().replace(/\s+/g, '_')
    if (lower === 'advance' || lower === 'immediate') return 'immediate'
    if (lower === 'not_decided') return 'not_decided'
    if (lower.includes('15')) return 'net_15'
    if (lower.includes('30')) return 'net_30'
    if (lower.includes('45')) return 'net_45'
    if (lower.includes('60')) return 'net_60'
    return 'net_30'
  }

  const fetchVendorData = async (vendorId: string) => {
    try {
      setIsLoadingData(true)
      const response = await vendorsApi.getById(vendorId)
      const v = response.data.data || response.data
      setVendorData({
        companyDetails: {
          companyName: v.companyName || '',
          vendorHandle: v.vendorHandle || '',
          logoUrl: v.logoUrl || null,
          brandName: v.brandName || '',
          gstNumber: v.gstin || '',
          panNumber: v.pan || '',
          msmeNumber: v.msmeNumber || '',
          isMsmeCertified: v.msmeNumber ? true : (v.isMsmeCertified ?? null),
          distributorBrands: v.distributorBrands || [],
          contactDetails: {
            primaryContact: v.contactPerson?.name || '',
            email: v.contactPerson?.email || '',
            phone: v.contactPerson?.phone || '',
            alternatePhone: v.secondaryContact?.phone || ''
          }
        },
        bankDetails: {
          accountHolderName: v.bankDetails?.accountName || '',
          bankName: v.bankDetails?.bankName || '',
          accountNumber: v.bankDetails?.accountNumber || '',
          ifscCode: v.bankDetails?.ifscCode || '',
          branch: v.bankDetails?.branch || '',
          accountType: v.bankDetails?.accountType || 'current',
        },
        addresses: {
          registered: {
            street: v.address?.addressLine1 || '',
            city: v.address?.city || '',
            state: v.address?.state || '',
            pincode: v.address?.pincode || '',
            country: v.address?.country || 'India',
          },
          warehouse: {
            street: v.warehouseAddress?.addressLine1 || '',
            city: v.warehouseAddress?.city || '',
            state: v.warehouseAddress?.state || '',
            pincode: v.warehouseAddress?.pincode || '',
            country: v.warehouseAddress?.country || 'India',
          }
        },
        categories: [],
        documents: v.documents || [],
        settings: {
          paymentTerms: normalizePaymentTerms(v.paymentTerms),
          creditDays: v.creditDays || parseInt(v.paymentTerms?.replace(/\D/g, '')) || 30,
          preferredDeliveryDays: v.preferredDeliveryDays || ['Mon','Tue','Wed','Thu','Fri'],
          isActive: v.isActive ?? true,
          portalAccess: v.portalAccess ?? false,
        },
      })
    } catch (error) {
      notify.error('Failed to load vendor data')
      navigate('/vendors')
    } finally {
      setIsLoadingData(false)
    }
  }

  const updateVendorData = (stepData: any, stepKey: keyof VendorData) => {
    setVendorData(prev => ({ ...prev, [stepKey]: stepData }))
  }

  const validateStep = (): string => {
    if (currentStep === 1) {
      const cd = vendorData.companyDetails
      if (!cd.companyName?.trim()) return 'Company name is required'
      if (!cd.vendorHandle?.trim()) return 'Vendor handle is required'
      if (cd.vendorHandle && !/^[a-z0-9-]+$/.test(cd.vendorHandle)) return 'Vendor handle can only contain lowercase letters, numbers, and hyphens'
      if (!cd.contactDetails?.primaryContact?.trim()) return 'Primary contact is required'
      if (!cd.contactDetails?.email?.trim()) return 'Email is required'
      if (cd.contactDetails?.email && !/^[^@]+@[^@]+\.[^@]+$/.test(cd.contactDetails.email)) return 'Invalid email format'
      if (!cd.contactDetails?.phone?.trim()) return 'Phone is required'
      if (cd.contactDetails?.phone && !/^[0-9]{10}$/.test(cd.contactDetails.phone)) return 'Phone must be exactly 10 digits'
      if (cd.gstNumber && !GSTIN_REGEX.test(cd.gstNumber.toUpperCase())) return 'Invalid GST format (e.g. 22AAAAA0000A1Z5)'
      if (!cd.gstNumber?.trim()) return 'GST number is required'
      if (!cd.panNumber?.trim()) return 'PAN number is required'
      if (cd.panNumber && !/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(cd.panNumber.toUpperCase())) return 'Invalid PAN format (e.g. AAAAA0000A)'
      if (cd.isMsmeCertified === null || cd.isMsmeCertified === undefined) return 'Please select whether the vendor is MSME certified'
      if (cd.isMsmeCertified === true && !cd.msmeNumber?.trim()) return 'MSME number is required'
      if (!cd.distributorBrands || cd.distributorBrands.length === 0) return 'At least one distributor / channel partner is required'
    }
    if (currentStep === 2) {
      const bd = vendorData.bankDetails
      if (!bd.accountHolderName?.trim()) return 'Account holder name is required'
      if (!bd.bankName?.trim()) return 'Bank name is required'
      if (!bd.accountNumber?.trim()) return 'Account number is required'
      if (!/^[0-9]{9,18}$/.test(bd.accountNumber || '')) return 'Account number must be 9-18 digits'
      if (!bd.ifscCode?.trim() || !IFSC_REGEX.test(bd.ifscCode.toUpperCase())) return 'Valid IFSC code is required (e.g. SBIN0001234)'
      if (!bd.branch?.trim()) return 'Branch name is required'
    }
    if (currentStep === 3) {
      const addr = vendorData.addresses.registered
      if (!addr?.street?.trim()) return 'Registered street address is required'
      if (!addr?.city?.trim()) return 'Registered city is required'
      if (!addr?.state?.trim()) return 'Registered state is required'
      if (!addr?.pincode || !PINCODE_REGEX.test(addr.pincode)) return 'Registered pincode must be a valid 6-digit number'
    }
    return ''
  }

  const buildPayload = (): any => ({
    companyName: vendorData.companyDetails.companyName,
    vendorHandle: vendorData.companyDetails.vendorHandle || undefined,
    logoUrl: vendorData.companyDetails.logoUrl || undefined,
    brandName: vendorData.companyDetails.brandName || null,
    gstNumber: vendorData.companyDetails.gstNumber,
    panNumber: vendorData.companyDetails.panNumber,
    msmeNumber: vendorData.companyDetails.msmeNumber || null,
    isMsmeCertified: vendorData.companyDetails.isMsmeCertified ?? null,
    distributorBrands: vendorData.companyDetails.distributorBrands || [],
    contactDetails: vendorData.companyDetails.contactDetails,
    bankDetails: vendorData.bankDetails,
    addresses: vendorData.addresses,
    settings: vendorData.settings,
    ownerType: 'tradenxt',
    ownerClientId: null,
  })

  // Persist data silently (no success toast)
  const persistData = async (): Promise<boolean> => {
    if (!vendorData.companyDetails.companyName?.trim()) return true // nothing to save yet
    try {
      if (savedVendorId) {
        await vendorsApi.update(savedVendorId, buildPayload())
      } else {
        const res = await vendorsApi.create(buildPayload())
        const newId = res.data?.data?.vendor?.id || res.data?.vendor?._id
        if (newId) setSavedVendorId(newId)
      }
      // Upload pending logo if present
      if (vendorData.companyDetails._pendingLogoFile) {
        const vid = savedVendorId
        if (vid) {
          try { await vendorsApi.uploadLogo(vid, vendorData.companyDetails._pendingLogoFile) } catch { /* non-fatal */ }
        }
      }
      return true
    } catch {
      return false
    }
  }

  const handleStepSave = async () => {
    const err = validateStep()
    if (err) { setStepError(err); return }
    setStepError('')
    setIsSaving(true)
    try {
      if (savedVendorId) {
        await vendorsApi.update(savedVendorId, buildPayload())
        notify.success('Vendor updated successfully!')
        navigate('/vendors')
      } else {
        const res = await vendorsApi.create(buildPayload())
        const newId = res.data?.data?.vendor?.id || res.data?.vendor?._id
        if (newId) setSavedVendorId(newId)
        notify.success('Vendor saved')
      }
    } catch (error: any) {
      notify.error(error.response?.data?.message || error.response?.data?.error || 'Failed to save')
    } finally {
      setIsSaving(false)
    }
  }

  const handleNext = async () => {
    const err = validateStep()
    if (err) { setStepError(err); return }
    setStepError('')
    // Auto-persist on every Next
    if (vendorData.companyDetails.companyName?.trim()) {
      setIsSaving(true)
      const saved = await persistData()
      setIsSaving(false)
      if (!saved) { setStepError('Auto-save failed. Please try again.'); return }
    }
    if (currentStep < STEPS.length) setCurrentStep(currentStep + 1)
  }

  const handlePrevious = async () => {
    setStepError('')
    if (vendorData.companyDetails.companyName?.trim()) {
      await persistData()
    }
    if (currentStep > 1) setCurrentStep(currentStep - 1)
  }

  const handleFinish = async () => {
    setIsSaving(true)
    try {
      if (savedVendorId) {
        await vendorsApi.update(savedVendorId, buildPayload())
        if (vendorData.companyDetails._pendingLogoFile) {
          try { await vendorsApi.uploadLogo(savedVendorId, vendorData.companyDetails._pendingLogoFile) } catch { /* non-fatal */ }
        }
      } else {
        const res = await vendorsApi.create(buildPayload())
        const vendorId = res.data?.data?.vendor?.id
        if (vendorId && vendorData.companyDetails._pendingLogoFile) {
          try { await vendorsApi.uploadLogo(vendorId, vendorData.companyDetails._pendingLogoFile) } catch { /* non-fatal */ }
        }
        // Upload certifications sequentially after vendor creation
        const certRows: { type: string; file: File }[] = (vendorData as any)._certifications || []
        for (const cert of certRows) {
          if (!cert.type || !cert.file || !vendorId) continue
          try {
            const fd = new FormData()
            fd.append('type', cert.type)
            fd.append('file', cert.file)
            await vendorsApi.uploadDocument(vendorId, fd)
          } catch {
            notify.error(`Warning: certification upload failed for type "${cert.type}". You can upload it later from vendor management.`)
          }
        }
      }
      const msg = vendorData.settings.portalAccess
        ? 'Vendor onboarded! Set credentials from Vendor Configurations.'
        : isEditMode ? 'Vendor updated successfully!' : 'Vendor created successfully!'
      notify.success(msg)
      navigate('/vendors')
    } catch (error: any) {
      notify.error(error.response?.data?.error || error.response?.data?.message || `Failed to ${isEditMode ? 'update' : 'create'} vendor`)
    } finally {
      setIsSaving(false)
    }
  }

  const CurrentStepComponent = STEPS[currentStep - 1].component

  return (
    <div className="min-h-screen bg-gray-50">
      {NotificationBanner}
      <div className="space-y-6">

        {/* Header */}
        <div className="mb-6">
          <button onClick={() => navigate('/vendors')} className="flex items-center text-sm text-gray-500 hover:text-gray-800 mb-3 transition-colors">
            <ArrowLeft className="h-4 w-4 mr-1.5" />
            Back to Vendors
          </button>
          <h1 className="text-2xl font-bold text-gray-900">
            {isEditMode ? 'Edit Vendor' : 'Onboard New Vendor'}
          </h1>
          {savedVendorId && !isEditMode && (
            <p className="text-xs text-green-600 mt-1">Draft saved — you can navigate between steps freely.</p>
          )}
        </div>

        {/* Stepper */}
        <div className="mb-6 bg-white border border-gray-200 rounded-xl px-6 py-4 shadow-sm">
          <div className="flex items-center">
            {STEPS.map((step, index) => (
              <div key={step.id} className="flex items-center flex-1 last:flex-none">
                <button
                  onClick={async () => {
                    setStepError('')
                    if (vendorData.companyDetails.companyName?.trim()) {
                      await persistData()
                    }
                    setCurrentStep(step.id)
                  }}
                  className="flex items-center gap-2 group"
                >
                  <div className={`flex items-center justify-center w-7 h-7 rounded-full border-2 transition-all text-xs font-semibold ${
                    currentStep > step.id
                      ? 'bg-green-500 border-green-500 text-white'
                      : currentStep === step.id
                      ? 'bg-primary-600 border-primary-600 text-white'
                      : 'bg-white border-gray-300 text-gray-400 group-hover:border-gray-400'
                  }`}>
                    {currentStep > step.id ? <Check className="h-3.5 w-3.5" /> : step.id}
                  </div>
                  <span className={`text-xs font-medium hidden sm:block ${
                    currentStep === step.id ? 'text-primary-700'
                    : currentStep > step.id ? 'text-green-700'
                    : 'text-gray-400'
                  }`}>
                    {step.name}
                  </span>
                </button>
                {index < STEPS.length - 1 && (
                  <div className={`flex-1 h-0.5 mx-3 ${currentStep > step.id ? 'bg-green-400' : 'bg-gray-200'}`} />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Error */}
        {stepError && (
          <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
            {stepError}
          </div>
        )}

        {/* Step content */}
        <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-8 mb-5 min-h-[500px]">
          {isLoadingData ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
            </div>
          ) : (
            <CurrentStepComponent data={vendorData} onUpdate={updateVendorData} isEditMode={isEditMode} savedVendorId={savedVendorId} />
          )}
        </div>

        {/* Navigation */}
        <div className="flex items-center justify-between">
          <button
            onClick={handlePrevious}
            disabled={currentStep === 1}
            className="btn-secondary disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2 text-sm"
          >
            <ArrowLeft className="h-4 w-4" />
            Previous
          </button>

          <div className="flex items-center gap-3">
            {/* Per-step save — edit mode */}
            {isEditMode && (
              <button
                onClick={handleStepSave}
                disabled={isSaving}
                className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 transition-colors"
              >
                <Save className="h-4 w-4" />
                {isSaving ? 'Saving...' : 'Save'}
              </button>
            )}

            {currentStep === STEPS.length ? (
              <button
                onClick={handleFinish}
                disabled={isSaving}
                className="btn-primary flex items-center gap-2 text-sm disabled:opacity-50"
              >
                <Check className="h-4 w-4" />
                {isSaving ? 'Saving...' : isEditMode ? 'Update Vendor' : 'Onboard Vendor'}
              </button>
            ) : (
              <button onClick={handleNext} disabled={isSaving} className="btn-primary flex items-center gap-2 text-sm disabled:opacity-50">
                Next <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
