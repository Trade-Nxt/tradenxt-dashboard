import { useState, useEffect, useRef } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, Save } from 'lucide-react'

import { useNotification } from '@/hooks/useNotification'
import { customersApi } from '@/services/api'
import CompanyDetailsStep from '@/components/customers/steps/CompanyDetailsStep'
import AddressStep from '@/components/customers/steps/AddressStep'
import LocationsStep, { LocationsStepHandle } from '@/components/customers/steps/LocationsStep'
import UsersStep, { UsersStepHandle } from '@/components/customers/steps/UsersStep'
import CxoUsersStep, { CxoUsersStepHandle } from '@/components/customers/steps/CxoUsersStep'
import DocumentsStep from '@/components/customers/steps/DocumentsStep'
import SettingsStep from '@/components/customers/steps/SettingsStep'

interface CustomerData {
  companyDetails: {
    companyName?: string
    clientHandle?: string
    logoUrl?: string | null
    _pendingLogoFile?: File
    gstNumber?: string
    panNumber?: string
    customerType?: 'main_admin' | 'branch'
    parentCustomerId?: string | null
    contactDetails?: {
      primaryContact?: string
      email?: string
      phone?: string
      alternatePhone?: string
    }
  }
  addresses: any
  billToAddress: any
  shipToAddress: any
  locations: any[]
  users: any[]
  cxoLogins: Array<{ _id?: string; email: string; label?: string; password?: string; passwordHash?: string }>
  documents: any[]
  settings: any
}

const STEPS = [
  { id: 1, name: 'Company Details', key: 'companyDetails' },
  { id: 2, name: 'Address', key: 'addresses' },
  { id: 3, name: 'Location Setup', key: 'locations' },
  { id: 4, name: 'User Creation', key: 'users' },
  { id: 5, name: 'CXO Users', key: 'cxoLogins' },
  { id: 6, name: 'Documents', key: 'documents' },
  { id: 7, name: 'Settings', key: 'settings' },
]

export default function CreateCustomerPage() {
  const { notify, NotificationBanner } = useNotification()
  const navigate = useNavigate()
  const { id } = useParams()
  const isEditMode = !!id
  const [currentStep, setCurrentStep] = useState(1)
  const [isSaving, setIsSaving] = useState(false)
  const [isLoadingData, setIsLoadingData] = useState(isEditMode)
  const [stepError, setStepError] = useState('')
  const [savedCustomerId, setSavedCustomerId] = useState<string | null>(id || null)
  const locationsStepRef = useRef<LocationsStepHandle>(null)
  const usersStepRef = useRef<UsersStepHandle>(null)
  const cxoUsersStepRef = useRef<CxoUsersStepHandle>(null)

  const [customerData, setCustomerData] = useState<CustomerData>({
    companyDetails: {},
    addresses: {},
    billToAddress: undefined as any,
    shipToAddress: undefined as any,
    locations: [],
    users: [],
    cxoLogins: [],
    documents: [],
    settings: {},
  })

  useEffect(() => {
    if (isEditMode && id) fetchCustomerData(id)
  }, [isEditMode, id])

  const fetchCustomerData = async (customerId: string) => {
    try {
      setIsLoadingData(true)
      const response = await customersApi.getById(customerId)
      const c = response.data as any
      setCustomerData({
        companyDetails: {
          companyName: c.companyName || '',
          clientHandle: c.clientHandle || '',
          logoUrl: c.logoUrl || null,
          gstNumber: c.gstNumber || c.gstin || '',
          panNumber: c.panNumber || '',
          customerType: c.customerType || 'main_admin',
          parentCustomerId: c.parentCustomerId || null,
          contactDetails: {
            primaryContact: c.contactDetails?.primaryContact || '',
            email: c.contactDetails?.email || '',
            phone: c.contactDetails?.phone || '',
            alternatePhone: c.contactDetails?.alternatePhone || ''
          }
        },
        addresses: c.addresses || {},
        billToAddress: c.billToAddress,
        shipToAddress: c.shipToAddress,
        locations: c.locations || [],
        users: c.users || [],
        cxoLogins: c.cxoLogins || [],
        documents: c.documents || [],
        settings: c.settings || {},
      })
    } catch {
      notify.error('Failed to load customer data')
      navigate('/customers')
    } finally {
      setIsLoadingData(false)
    }
  }

  const updateCustomerData = (stepData: any, stepKey: keyof CustomerData) => {
    setCustomerData(prev => ({ ...prev, [stepKey]: stepData }))
  }

  const validateStep = (): string => {
    if (currentStep === 1) {
      const cd = customerData.companyDetails
      if (!cd.customerType) return 'Please select a customer type'
      if (!cd.companyName?.trim()) return 'Company name is required'
      if (cd.customerType === 'main_admin' && !cd.clientHandle?.trim()) return 'Client handle is required for main clients'
      if (cd.customerType === 'main_admin' && cd.clientHandle && !/^[a-z0-9-]+$/.test(cd.clientHandle)) return 'Client handle can only contain lowercase letters, numbers, and hyphens'
      if (!cd.contactDetails?.email?.trim()) return 'Company email is required'
      if (!cd.contactDetails?.phone?.trim()) return 'Phone number is required'
      if (!cd.contactDetails?.primaryContact?.trim()) return 'Primary contact name is required'
      if (cd.customerType === 'branch' && !cd.parentCustomerId) return 'Please select a parent main client for this branch'
    }
    if (currentStep === 2) {
      const bt = customerData.billToAddress
      const st = customerData.shipToAddress
      if (!bt?.addressLine1?.trim()) return 'Bill To address line 1 is required'
      if (!bt?.city?.trim()) return 'Bill To city is required'
      if (!bt?.state?.trim()) return 'Bill To state is required'
      if (!bt?.pincode?.trim()) return 'Bill To pincode is required'
      if (!st?.addressLine1?.trim()) return 'Ship To address line 1 is required'
      if (!st?.city?.trim()) return 'Ship To city is required'
      if (!st?.state?.trim()) return 'Ship To state is required'
      if (!st?.pincode?.trim()) return 'Ship To pincode is required'
    }
    return ''
  }

  const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/

  const persistData = async (data: CustomerData): Promise<boolean> => {
    const rawGst = data.companyDetails.gstNumber?.trim().toUpperCase() || ''
    const payload: any = {
      companyName: data.companyDetails.companyName,
      clientHandle: data.companyDetails.clientHandle || undefined,
      logoUrl: data.companyDetails.logoUrl || undefined,
      gstNumber: rawGst || undefined,
      gstin: GSTIN_REGEX.test(rawGst) ? rawGst : undefined,
      panNumber: data.companyDetails.panNumber,
      customerType: data.companyDetails.customerType || 'main_admin',
      parentCustomerId: data.companyDetails.parentCustomerId || null,
      contactDetails: data.companyDetails.contactDetails,
      addresses: data.addresses,
      billToAddress: data.billToAddress,
      shipToAddress: data.shipToAddress,
      locations: data.locations,
      settings: { ...data.settings, approvalRequired: true },
      cxoLogins: data.cxoLogins ?? [],
      // users intentionally omitted — sent only on final submit
    }
    try {
      let customerId = savedCustomerId
      if (customerId) {
        await customersApi.update(customerId, payload)
      } else {
        const res = await customersApi.create(payload)
        const resData = res.data as any
        const newId = resData?.customer?.id || resData?.id
        if (newId) { setSavedCustomerId(newId); customerId = newId }
      }
      if (customerId && data.companyDetails._pendingLogoFile) {
        try { await customersApi.uploadLogo(customerId, data.companyDetails._pendingLogoFile) } catch { /* non-fatal */ }
      }
      return true
    } catch {
      return false
    }
  }

  const buildPayload = (): any => {
    const rawGst = customerData.companyDetails.gstNumber?.trim().toUpperCase() || ''
    return {
      companyName: customerData.companyDetails.companyName,
      clientHandle: customerData.companyDetails.clientHandle || undefined,
      logoUrl: customerData.companyDetails.logoUrl || undefined,
      gstNumber: rawGst || undefined,
      gstin: GSTIN_REGEX.test(rawGst) ? rawGst : undefined,
      panNumber: customerData.companyDetails.panNumber,
      customerType: customerData.companyDetails.customerType || 'main_admin',
      parentCustomerId: customerData.companyDetails.parentCustomerId || null,
      contactDetails: customerData.companyDetails.contactDetails,
      addresses: customerData.addresses,
      billToAddress: customerData.billToAddress,
      shipToAddress: customerData.shipToAddress,
      locations: customerData.locations,
      settings: { ...customerData.settings, approvalRequired: true },
      cxoLogins: customerData.cxoLogins ?? [],
      users: customerData.users,
    }
  }

  const autoSaveSubForms = async (step: number, context: 'saving' | 'proceeding'): Promise<boolean> => {
    if (step === 3 && locationsStepRef.current) {
      const ok = await locationsStepRef.current.tryAutoSave()
      if (!ok) { setStepError(`Please complete all required location fields before ${context}.`); return false }
    }
    if (step === 4 && usersStepRef.current) {
      const ok = await usersStepRef.current.tryAutoSave()
      if (!ok) { setStepError(`Please complete all required user fields before ${context}.`); return false }
    }
    if (step === 5 && cxoUsersStepRef.current) {
      const ok = await cxoUsersStepRef.current.tryAutoSave()
      if (!ok) { setStepError(`Please complete all required CXO login fields before ${context}.`); return false }
    }
    return true
  }

  const handleStepSave = async () => {
    if (!await autoSaveSubForms(currentStep, 'saving')) return
    const err = validateStep()
    if (err) { setStepError(err); return }
    setStepError('')
    setIsSaving(true)
    try {
      if (savedCustomerId) {
        const res = await customersApi.update(savedCustomerId, buildPayload())
        notify.success('Customer updated successfully!')
        showUserResults((res.data as any)?.userResults)
        navigate('/customers')
      } else {
        const res = await customersApi.create(buildPayload())
        const resData = res.data as any
        const newId = resData?.customer?.id || resData?.id
        if (newId) setSavedCustomerId(newId)
        notify.success('Customer saved')
        showUserResults(resData?.userResults)
      }
    } catch (error: any) {
      notify.error(error.response?.data?.message || error.response?.data?.error || 'Failed to save')
    } finally {
      setIsSaving(false)
    }
  }

  const handleNext = async () => {
    if (!await autoSaveSubForms(currentStep, 'proceeding')) return
    const err = validateStep()
    if (err) { setStepError(err); return }
    setStepError('')
    if (customerData.companyDetails.companyName?.trim()) {
      setIsSaving(true)
      const saved = await persistData(customerData)
      setIsSaving(false)
      if (!saved) { setStepError('Auto-save failed. Please try again.'); return }
    }
    if (currentStep < STEPS.length) setCurrentStep(currentStep + 1)
  }

  const handlePrevious = async () => {
    setStepError('')
    if (customerData.companyDetails.companyName?.trim()) {
      await persistData(customerData)
    }
    if (currentStep > 1) setCurrentStep(currentStep - 1)
  }

  const showUserResults = (userResults: any[]) => {
    if (!userResults?.length) return
    userResults.forEach(r => {
      const cognitoMsg = r.cognito === 'created' ? '✓ Cognito invite sent'
        : r.cognito === 'skipped' ? '✓ Already in Cognito'
        : '(existing user)'
      if (r.status === 'created') notify.success(`${r.email} — created. ${cognitoMsg}`)
      else if (r.status === 'updated') notify.success(`${r.email} — updated. ${cognitoMsg}`)
      else if (r.status === 'skipped') notify.success(`${r.email} — already exists, skipped`)
    })
  }

  const handleFinish = async () => {
    if (!await autoSaveSubForms(currentStep, 'saving')) return
    setIsSaving(true)
    try {
      if (savedCustomerId) {
        const res = await customersApi.update(savedCustomerId, buildPayload())
        if (customerData.companyDetails._pendingLogoFile) {
          try { await customersApi.uploadLogo(savedCustomerId, customerData.companyDetails._pendingLogoFile) } catch { /* non-fatal */ }
        }
        notify.success(isEditMode ? 'Customer updated successfully!' : 'Customer created successfully!')
        showUserResults((res.data as any)?.userResults)
      } else {
        const res = await customersApi.create(buildPayload())
        const resData = res.data as any
        const newId = resData?.customer?.id || resData?.id
        if (newId && customerData.companyDetails._pendingLogoFile) {
          try { await customersApi.uploadLogo(newId, customerData.companyDetails._pendingLogoFile) } catch { /* non-fatal */ }
        }
        notify.success('Customer created successfully!')
        showUserResults(resData?.userResults)
      }
      navigate('/customers')
    } catch (error: any) {
      notify.error(error.response?.data?.message || error.response?.data?.error || 'Failed to save customer')
    } finally {
      setIsSaving(false)
    }
  }

  const renderStep = () => {
    if (isLoadingData) {
      return (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
        </div>
      )
    }
    switch (currentStep) {
      case 3: return <LocationsStep ref={locationsStepRef} data={customerData} onUpdate={updateCustomerData} />
      case 4: return <UsersStep ref={usersStepRef} data={customerData} onUpdate={updateCustomerData} />
      case 5: return <CxoUsersStep ref={cxoUsersStepRef} data={customerData} onUpdate={updateCustomerData} />
      case 6: return <DocumentsStep data={{ ...customerData, _id: savedCustomerId }} onUpdate={updateCustomerData} />
      case 1: return <CompanyDetailsStep data={customerData} onUpdate={updateCustomerData} savedCustomerId={savedCustomerId} />
      case 2: return <AddressStep data={customerData} onUpdate={updateCustomerData} />
      case 7: return <SettingsStep data={customerData} onUpdate={updateCustomerData} />
      default: return null
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {NotificationBanner}
      <div className="space-y-6">

        {/* Header */}
        <div className="mb-6">
          <button onClick={() => navigate('/customers')} className="flex items-center text-sm text-gray-500 hover:text-gray-800 mb-3 transition-colors">
            <ArrowLeft className="h-4 w-4 mr-1.5" />
            Back to Customers
          </button>
          <h1 className="text-2xl font-bold text-gray-900">
            {isEditMode ? 'Edit Customer' : 'Create New Customer'}
          </h1>
          {savedCustomerId && !isEditMode && (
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
                    if (customerData.companyDetails.companyName?.trim()) {
                      await persistData(customerData)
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
                    currentStep === step.id ? 'text-primary-700' : currentStep > step.id ? 'text-green-700' : 'text-gray-400'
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
          {renderStep()}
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
                {isSaving ? 'Saving...' : isEditMode ? 'Update Customer' : 'Create Customer'}
              </button>
            ) : (
              <button onClick={handleNext} className="btn-primary flex items-center gap-2 text-sm">
                Next
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
