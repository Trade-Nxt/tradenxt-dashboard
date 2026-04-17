import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check } from 'lucide-react'
import { toast } from 'sonner'
import { vendorsApi } from '@/services/api'
import VendorCompanyDetailsStep from '@/components/vendors/steps/VendorCompanyDetailsStep'
import VendorBankDetailsStep from '@/components/vendors/steps/VendorBankDetailsStep'
import VendorAddressStep from '@/components/vendors/steps/VendorAddressStep'
import VendorCategoriesStep from '@/components/vendors/steps/VendorCategoriesStep'
import VendorDocumentsStep from '@/components/vendors/steps/VendorDocumentsStep'
import VendorSettingsStep from '@/components/vendors/steps/VendorSettingsStep'

interface VendorData {
  companyDetails: {
    companyName?: string
    gstNumber?: string
    panNumber?: string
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

const steps = [
  { id: 1, name: 'Company Details', component: VendorCompanyDetailsStep },
  { id: 2, name: 'Bank Details', component: VendorBankDetailsStep },
  { id: 3, name: 'Address Information', component: VendorAddressStep },
  { id: 4, name: 'Categories', component: VendorCategoriesStep },
  { id: 5, name: 'Document Upload', component: VendorDocumentsStep },
  { id: 6, name: 'Settings & Portal', component: VendorSettingsStep },
]

export default function CreateVendorPage() {
  const navigate = useNavigate()
  const { id } = useParams()
  const isEditMode = !!id
  const [currentStep, setCurrentStep] = useState(1)
  const [isLoading, setIsLoading] = useState(false)
  const [isLoadingData, setIsLoadingData] = useState(isEditMode)
  const [vendorData, setVendorData] = useState<VendorData>({
    companyDetails: {},
    bankDetails: {},
    addresses: {},
    categories: [],
    documents: [],
    settings: { paymentTerms: 'net_30', creditDays: 30, preferredDeliveryDays: ['Mon','Tue','Wed','Thu','Fri'], isActive: true, portalAccess: true }
  })

  useEffect(() => {
    if (isEditMode && id) {
      fetchVendorData(id)
    }
  }, [isEditMode, id])

  const fetchVendorData = async (vendorId: string) => {
    try {
      setIsLoadingData(true)
      const response = await vendorsApi.getById(vendorId)
      const v = response.data.data || response.data

      setVendorData({
        companyDetails: {
          companyName: v.companyName || '',
          gstNumber: v.gstin || '',
          panNumber: v.pan || '',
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
        categories: (v.categories || []).map((c: any) => ({
          categoryId: c._id || c,
          categoryName: c.name || '',
          leadTimeDays: v.leadTimeDays || 7,
          priceListUploaded: false,
        })),
        documents: v.documents || [],
        settings: {
          paymentTerms: v.paymentTerms?.replace('Net ', 'net_') || 'net_30',
          creditDays: parseInt(v.paymentTerms?.replace('Net ', '')) || 30,
          preferredDeliveryDays: v.preferredDeliveryDays || ['Mon','Tue','Wed','Thu','Fri'],
          isActive: v.isActive ?? true,
          portalAccess: v.portalAccess ?? false,
        }
      })
    } catch (error) {
      console.error('Failed to fetch vendor:', error)
      toast.error('Failed to load vendor data')
      navigate('/vendors')
    } finally {
      setIsLoadingData(false)
    }
  }

  const updateVendorData = (stepData: any, stepKey: keyof VendorData) => {
    setVendorData(prev => ({ ...prev, [stepKey]: stepData }))
  }

  const handleNext = () => {
    if (currentStep < steps.length) {
      // Step 1 validation
      if (currentStep === 1) {
        const cd = vendorData.companyDetails
        if (!cd.companyName?.trim()) { alert('Company name is required'); return }
        if (!cd.contactDetails?.email?.trim()) { alert('Email is required'); return }
        if (!cd.contactDetails?.phone?.trim()) { alert('Phone is required'); return }
        if (!cd.contactDetails?.primaryContact?.trim()) { alert('Primary contact is required'); return }
      }
      // Step 2 validation
      if (currentStep === 2) {
        const bd = vendorData.bankDetails
        if (!bd.accountHolderName?.trim()) { alert('Account holder name is required'); return }
        if (!bd.bankName?.trim()) { alert('Bank name is required'); return }
        if (!bd.accountNumber?.trim()) { alert('Account number is required'); return }
        if (!bd.ifscCode?.trim() || !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(bd.ifscCode)) { alert('Valid IFSC code is required'); return }
      }
      setCurrentStep(currentStep + 1)
    }
  }

  const handlePrevious = () => {
    if (currentStep > 1) setCurrentStep(currentStep - 1)
  }

  const handleSubmit = async () => {
    // Validate password if portal access is enabled
    if (vendorData.settings.portalAccess) {
      if (!vendorData.settings.password || vendorData.settings.password.length < 6) {
        toast.error('Please set a password (min 6 characters) for vendor portal access')
        return
      }
    }

    try {
      setIsLoading(true)

      const payload = {
        companyName: vendorData.companyDetails.companyName,
        gstNumber: vendorData.companyDetails.gstNumber,
        panNumber: vendorData.companyDetails.panNumber,
        contactDetails: vendorData.companyDetails.contactDetails,
        bankDetails: vendorData.bankDetails,
        addresses: vendorData.addresses,
        categories: vendorData.categories,
        settings: {
          ...vendorData.settings,
          password: vendorData.settings.portalAccess ? vendorData.settings.password : undefined,
        },
      }

      if (isEditMode && id) {
        await vendorsApi.update(id, payload)
        toast.success('Vendor updated successfully!')
      } else {
        const res = await vendorsApi.create(payload)
        if (res.data?.data?.userCreationError) {
          toast.warning(res.data.data.userCreationError, { duration: 8000 })
        } else {
          const msg = vendorData.settings.portalAccess
            ? 'Vendor onboarded successfully! Portal credentials set.'
            : 'Vendor created successfully!'
          toast.success(msg)
        }
      }
      navigate('/vendors')
    } catch (error: any) {
      toast.error(error.response?.data?.error || error.response?.data?.message || `Failed to ${isEditMode ? 'update' : 'create'} vendor`)
    } finally {
      setIsLoading(false)
    }
  }

  const CurrentStepComponent = steps[currentStep - 1].component

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <button onClick={() => navigate('/vendors')} className="flex items-center text-gray-600 hover:text-gray-900 mb-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Vendors
          </button>
          <h1 className="text-2xl font-bold text-gray-900">
            {isEditMode ? 'Edit Vendor' : 'Onboard New Vendor'}
          </h1>
        </div>

        {/* Progress Steps */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            {steps.map((step, index) => (
              <div key={step.id} className="flex items-center">
                <div className={`flex items-center justify-center w-8 h-8 rounded-full border-2 ${
                  currentStep > step.id
                    ? 'bg-green-500 border-green-500 text-white'
                    : currentStep === step.id
                    ? 'bg-primary-500 border-primary-500 text-white'
                    : 'bg-white border-gray-300 text-gray-500'
                }`}>
                  {currentStep > step.id ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <span className="text-sm font-medium">{step.id}</span>
                  )}
                </div>
                <span className={`ml-2 text-sm font-medium ${
                  currentStep >= step.id ? 'text-gray-900' : 'text-gray-500'
                }`}>
                  {step.name}
                </span>
                {index < steps.length - 1 && (
                  <div className={`w-12 h-0.5 mx-4 ${
                    currentStep > step.id ? 'bg-green-500' : 'bg-gray-300'
                  }`} />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Step Content */}
        <div className="card p-8 mb-6 min-h-[600px]">
          {isLoadingData ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
            </div>
          ) : (
            <CurrentStepComponent data={vendorData} onUpdate={updateVendorData} />
          )}
        </div>

        {/* Navigation */}
        <div className="flex justify-between">
          <button
            onClick={handlePrevious}
            disabled={currentStep === 1}
            className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Previous
          </button>

          {currentStep === steps.length ? (
            <button
              onClick={handleSubmit}
              disabled={isLoading}
              className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? 'Saving...' : (isEditMode ? 'Update Vendor' : 'Onboard Vendor')}
            </button>
          ) : (
            <button onClick={handleNext} className="btn-primary flex items-center">
              Next
              <ArrowRight className="h-4 w-4 ml-2" />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
