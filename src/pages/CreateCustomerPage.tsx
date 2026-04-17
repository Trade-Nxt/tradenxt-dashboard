import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check } from 'lucide-react'
import { toast } from 'sonner'
import { customersApi } from '@/services/api'
import CompanyDetailsStep from '@/components/customers/steps/CompanyDetailsStep'

interface CustomerData {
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
  addresses: any
  locations: any[]
  users: any[]
  documents: any[]
  settings: any
}
import AddressStep from '@/components/customers/steps/AddressStep'
import LocationsStep from '@/components/customers/steps/LocationsStep'
import UsersStep from '@/components/customers/steps/UsersStep'
import DocumentsStep from '@/components/customers/steps/DocumentsStep'
import SettingsStep from '@/components/customers/steps/SettingsStep'

const steps = [
  { id: 1, name: 'Company Details', component: CompanyDetailsStep },
  { id: 2, name: 'Address Information', component: AddressStep },
  { id: 3, name: 'Location Setup', component: LocationsStep },
  { id: 4, name: 'User Creation', component: UsersStep },
  { id: 5, name: 'Document Upload', component: DocumentsStep },
  { id: 6, name: 'Settings Configuration', component: SettingsStep },
]

export default function CreateCustomerPage() {
  const navigate = useNavigate()
  const { id } = useParams()
  const isEditMode = !!id
  const [currentStep, setCurrentStep] = useState(1)
  const [isLoading, setIsLoading] = useState(false)
  const [isLoadingData, setIsLoadingData] = useState(isEditMode)
  const [customerData, setCustomerData] = useState<CustomerData>({
    companyDetails: {},
    addresses: {},
    locations: [],
    users: [],
    documents: [],
    settings: {}
  })

  useEffect(() => {
    if (isEditMode && id) {
      fetchCustomerData(id)
    }
  }, [isEditMode, id])

  const fetchCustomerData = async (customerId: string) => {
    try {
      setIsLoadingData(true)
      const response = await customersApi.getById(customerId)
      console.log('Customer API Response:', response)
      console.log('Customer API Response Data:', response.data)
      
      // The API returns customer data directly in response.data
      const customer = response.data
      console.log('Customer object:', customer)
      
      setCustomerData({
        companyDetails: {
          companyName: customer.companyName || '',
          gstNumber: customer.gstNumber || '',
          panNumber: customer.panNumber || '',
          contactDetails: {
            primaryContact: customer.contactDetails?.primaryContact || '',
            email: customer.contactDetails?.email || '',
            phone: customer.contactDetails?.phone || '',
            alternatePhone: customer.contactDetails?.alternatePhone || ''
          }
        },
        addresses: customer.addresses || {},
        locations: customer.locations || [],
        users: customer.users || [],
        documents: customer.documents || [],
        settings: customer.settings || {}
      })
    } catch (error) {
      console.error('Failed to fetch customer:', error)
      toast.error('Failed to load customer data')
      navigate('/customers')
    } finally {
      setIsLoadingData(false)
    }
  }

  const updateCustomerData = (stepData: any, stepKey: keyof CustomerData) => {
    setCustomerData(prev => ({
      ...prev,
      [stepKey]: stepData
    }))
  }

  const handleNext = () => {
    if (currentStep < steps.length) {
      // Validate step 1 required fields before proceeding
      if (currentStep === 1) {
        const cd = customerData.companyDetails
        if (!cd.companyName?.trim()) { alert('Company name is required'); return }
        if (!cd.contactDetails?.email?.trim()) { alert('Company email is required'); return }
        if (!cd.contactDetails?.phone?.trim()) { alert('Phone number is required'); return }
        if (!cd.contactDetails?.primaryContact?.trim()) { alert('Primary contact name is required'); return }
      }
      setCurrentStep(currentStep + 1)
    }
  }

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1)
    }
  }

  const handleSubmit = async () => {
    try {
      setIsLoading(true)
      
      const payload = {
        companyName: customerData.companyDetails.companyName,
        gstNumber: customerData.companyDetails.gstNumber,
        panNumber: customerData.companyDetails.panNumber,
        contactDetails: customerData.companyDetails.contactDetails,
        addresses: customerData.addresses,
        locations: customerData.locations,
        settings: customerData.settings,
        users: customerData.users
      }

      if (isEditMode && id) {
        await customersApi.update(id, payload)
        toast.success('Customer updated successfully!')
      } else {
        await customersApi.create(payload)
        toast.success('Customer created successfully!')
      }
      navigate('/customers')
    } catch (error: any) {
      toast.error(error.response?.data?.message || `Failed to ${isEditMode ? 'update' : 'create'} customer`)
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
          <button
            onClick={() => navigate('/customers')}
            className="flex items-center text-gray-600 hover:text-gray-900 mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Customers
          </button>
          <h1 className="text-2xl font-bold text-gray-900">
            {isEditMode ? 'Edit Customer' : 'Create New Customer'}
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
            <CurrentStepComponent
              data={customerData}
              onUpdate={updateCustomerData}
            />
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
              {isLoading ? 'Saving...' : (isEditMode ? 'Update Customer' : 'Create Customer')}
            </button>
          ) : (
            <button
              onClick={handleNext}
              className="btn-primary flex items-center"
            >
              Next
              <ArrowRight className="h-4 w-4 ml-2" />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}