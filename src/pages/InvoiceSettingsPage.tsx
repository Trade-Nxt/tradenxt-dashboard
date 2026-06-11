import { useEffect, useState } from 'react'
import { api } from '@/services/api'
import { Settings, Trash2, Plus, Pencil, Check, X } from 'lucide-react'

const PAYMENT_TERMS_OPTIONS = [
  { value: 'Immediate', label: 'Immediate Payment' },
  { value: 'Net 15', label: 'NET 15' },
  { value: 'Net 30', label: 'NET 30' },
  { value: 'Net 45', label: 'NET 45' },
  { value: 'Net 60', label: 'NET 60' },
]

export default function InvoiceSettingsPage() {
  const [settings, setSettings] = useState<any[]>([])
  const [customers, setCustomers] = useState<any[]>([])
  const [vendors, setVendors] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editTerms, setEditTerms] = useState('')

  // Form state
  const [selectedCustomer, setSelectedCustomer] = useState('')
  const [selectedVendor, setSelectedVendor] = useState('')
  const [selectedTerms, setSelectedTerms] = useState('')
  const [vendorsLoading, setVendorsLoading] = useState(false)

  const fetchSettings = async () => {
    try {
      const res = await api.get('/invoice-settings')
      setSettings(res.data.data || [])
    } catch (e) { console.error(e) }
  }

  const fetchCustomers = async () => {
    try {
      const res = await api.get('/customers', { params: { limit: 500, customerType: 'main_admin' } })
      setCustomers(res.data.customers || [])
    } catch (e) { console.error(e) }
  }

  useEffect(() => {
    Promise.all([fetchSettings(), fetchCustomers()]).then(() => setLoading(false))
  }, [])

  const fetchVendors = async (customerId: string) => {
    setVendorsLoading(true)
    try {
      const res = await api.get(`/invoice-settings/vendors/${customerId}`)
      setVendors(res.data.data || [])
    } catch (e) { console.error(e) }
    setVendorsLoading(false)
  }

  const handleCustomerChange = (customerId: string) => {
    setSelectedCustomer(customerId)
    setSelectedVendor('')
    setVendors([])
    if (customerId) fetchVendors(customerId)
  }

  const handleSave = async () => {
    if (!selectedCustomer || !selectedVendor || !selectedTerms) return
    setSaving(true)
    try {
      await api.post('/invoice-settings', {
        customerId: selectedCustomer,
        vendorId: selectedVendor,
        paymentTerms: selectedTerms
      })
      await fetchSettings()
      setSelectedCustomer('')
      setSelectedVendor('')
      setSelectedTerms('')
      setVendors([])
    } catch (e: any) {
      alert(e.response?.data?.error || 'Failed to save')
    }
    setSaving(false)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Remove this invoice setting?')) return
    try {
      await api.delete(`/invoice-settings/${id}`)
      await fetchSettings()
    } catch (e) { console.error(e) }
  }

  const handleEdit = (s: any) => {
    setEditingId(s._id)
    setEditTerms(s.paymentTerms)
  }

  const handleEditSave = async (s: any) => {
    if (!editTerms) return
    setSaving(true)
    try {
      await api.post('/invoice-settings', {
        customerId: s.customerId?._id || s.customerId,
        vendorId: s.vendorId?._id || s.vendorId,
        paymentTerms: editTerms
      })
      await fetchSettings()
      setEditingId(null)
      setEditTerms('')
    } catch (e: any) {
      alert(e.response?.data?.error || 'Failed to update')
    }
    setSaving(false)
  }

  const getTermsLabel = (val: string) =>
    PAYMENT_TERMS_OPTIONS.find(o => o.value === val)?.label || val

  const getDaysFromTerms = (terms: string) => {
    if (terms === 'Immediate') return 0
    const num = parseInt(terms.split(' ')[1])
    return isNaN(num) ? 30 : num
  }

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Invoice Settings</h1>
        <p className="text-gray-600">Map client-vendor pairs to invoice payment terms. Orders will auto-generate invoices with the configured terms.</p>
      </div>

      {/* Add New Mapping */}
      <div className="card p-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
          <Plus className="h-5 w-5" /> Add Mapping
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Client</label>
            <select
              value={selectedCustomer}
              onChange={(e) => handleCustomerChange(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
            >
              <option value="">Select Client</option>
              {customers.map((c: any) => (
                <option key={c._id} value={c._id}>{c.companyName}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Vendor</label>
            <select
              value={selectedVendor}
              onChange={(e) => setSelectedVendor(e.target.value)}
              disabled={!selectedCustomer || vendorsLoading}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 disabled:opacity-50"
            >
              <option value="">{vendorsLoading ? 'Loading...' : 'Select Vendor'}</option>
              {vendors.map((v: any) => (
                <option key={v._id} value={v._id}>{v.companyName}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Invoice Type</label>
            <select
              value={selectedTerms}
              onChange={(e) => setSelectedTerms(e.target.value)}
              disabled={!selectedVendor}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 disabled:opacity-50"
            >
              <option value="">Select Terms</option>
              {PAYMENT_TERMS_OPTIONS.map(opt => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>
          <div>
            <button
              onClick={handleSave}
              disabled={!selectedCustomer || !selectedVendor || !selectedTerms || saving}
              className="w-full px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
            >
              {saving ? 'Saving...' : 'Save Mapping'}
            </button>
          </div>
        </div>
      </div>

      {/* Existing Mappings */}
      <div className="card">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
            <Settings className="h-5 w-5" /> Active Mappings ({settings.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Client</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Vendor</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Invoice Type</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Billing Cycle</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {settings.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-gray-500">
                    No invoice settings configured yet. Add a mapping above.
                  </td>
                </tr>
              ) : (
                settings.map((s: any) => (
                  <tr key={s._id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">
                      {s.customerId?.companyName || '—'}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-700">
                      {s.vendorId?.companyName || '—'}
                    </td>
                    <td className="px-6 py-4">
                      {editingId === s._id ? (
                        <select
                          value={editTerms}
                          onChange={(e) => setEditTerms(e.target.value)}
                          className="px-2 py-1 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500"
                        >
                          {PAYMENT_TERMS_OPTIONS.map(opt => (
                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                          ))}
                        </select>
                      ) : (
                        <span className="inline-flex px-2.5 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                          {getTermsLabel(s.paymentTerms)}
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {getDaysFromTerms(editingId === s._id ? editTerms : s.paymentTerms) === 0
                        ? 'Immediate on delivery'
                        : `Every ${getDaysFromTerms(editingId === s._id ? editTerms : s.paymentTerms)} days — all delivered orders in period`}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        {s.isBYVManaged ? (
                          <span className="text-xs text-purple-600 bg-purple-50 px-2 py-1 rounded-full font-medium">Managed by Client</span>
                        ) : editingId === s._id ? (
                          <>
                            <button
                              onClick={() => handleEditSave(s)}
                              disabled={saving}
                              className="text-green-600 hover:text-green-800"
                              title="Save"
                            >
                              <Check className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => { setEditingId(null); setEditTerms('') }}
                              className="text-gray-500 hover:text-gray-700"
                              title="Cancel"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              onClick={() => handleEdit(s)}
                              className="text-primary-600 hover:text-primary-800"
                              title="Edit"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(s._id)}
                              className="text-red-500 hover:text-red-700"
                              title="Delete"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Info Card */}
      <div className="card p-5 bg-blue-50 border-blue-200">
        <h3 className="text-sm font-semibold text-blue-900 mb-2">How it works</h3>
        <ul className="text-sm text-blue-800 space-y-1 list-disc list-inside">
          <li><strong>Immediate Payment:</strong> Invoice generated per order upon delivery, due immediately.</li>
          <li><strong>NET 15/30/45/60:</strong> All orders marked delivered within the period are consolidated. One invoice covers the entire billing cycle. Marked as paid once settled.</li>
          <li>When a vendor is onboarded with payment terms selected, the mapping is auto-created here.</li>
          <li>If "Not yet decided" was selected during onboarding, the mapping must be created here before the vendor can be used.</li>
          <li>Vendors without an invoice setting <strong>cannot be assigned</strong> to any order.</li>
        </ul>
      </div>
    </div>
  )
}
