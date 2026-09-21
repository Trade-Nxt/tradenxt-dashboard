import { useEffect, useState, useRef } from 'react'
import { Search, Save, Upload, ToggleLeft, ToggleRight, Building2, Loader2 } from 'lucide-react'
import { customersApi, challanBrandingApi } from '@/services/api'
import { toast } from 'sonner'

interface BrandingForm {
  useCustomBranding: boolean
  companyName: string
  companyAddress: string
  gstin: string
  phone: string
  email: string
  website: string
  termsText: string
  logoUrl: string
}

const EMPTY_FORM: BrandingForm = {
  useCustomBranding: false,
  companyName: '',
  companyAddress: '',
  gstin: '',
  phone: '',
  email: '',
  website: '',
  termsText: '',
  logoUrl: '',
}

export default function ChallanBrandingPage() {
  const [customers, setCustomers] = useState<any[]>([])
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [selectedName, setSelectedName] = useState('')
  const [form, setForm] = useState<BrandingForm>(EMPTY_FORM)
  const [logoFile, setLogoFile] = useState<File | null>(null)
  const [logoPreview, setLogoPreview] = useState<string | null>(null)
  const [loadingCustomers, setLoadingCustomers] = useState(false)
  const [loadingProfile, setLoadingProfile] = useState(false)
  const [saving, setSaving] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Fetch main-admin customers for the picker
  useEffect(() => {
    setLoadingCustomers(true)
    customersApi.getAll({ limit: 200, customerType: 'main_admin' })
      .then(r => setCustomers(r.data?.customers || []))
      .catch(() => toast.error('Failed to load customers'))
      .finally(() => setLoadingCustomers(false))
  }, [])

  const filteredCustomers = customers.filter(c =>
    c.companyName?.toLowerCase().includes(search.toLowerCase())
  )

  const handleSelectCustomer = async (id: string, name: string) => {
    setSelectedId(id)
    setSelectedName(name)
    setLogoFile(null)
    setLogoPreview(null)
    setLoadingProfile(true)
    try {
      const res = await challanBrandingApi.get(id)
      const p = res.data?.data
      setForm(p ? {
        useCustomBranding: p.useCustomBranding ?? false,
        companyName:    p.companyName    ?? '',
        companyAddress: p.companyAddress ?? '',
        gstin:          p.gstin          ?? '',
        phone:          p.phone          ?? '',
        email:          p.email          ?? '',
        website:        p.website        ?? '',
        termsText:      p.termsText      ?? '',
        logoUrl:        p.logoUrl        ?? '',
      } : EMPTY_FORM)
    } catch {
      toast.error('Failed to load branding profile')
      setForm(EMPTY_FORM)
    } finally {
      setLoadingProfile(false)
    }
  }

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) { toast.error('Only image files allowed'); return }
    if (file.size > 5 * 1024 * 1024) { toast.error('Logo must be under 5 MB'); return }
    setLogoFile(file)
    setLogoPreview(URL.createObjectURL(file))
  }

  const handleSave = async () => {
    if (!selectedId) return
    setSaving(true)
    try {
      if (logoFile) {
        const fd = new FormData()
        fd.append('logo', logoFile)
        fd.append('useCustomBranding', String(form.useCustomBranding))
        fd.append('companyName',    form.companyName)
        fd.append('companyAddress', form.companyAddress)
        fd.append('gstin',          form.gstin)
        fd.append('phone',          form.phone)
        fd.append('email',          form.email)
        fd.append('website',        form.website)
        fd.append('termsText',      form.termsText)
        await challanBrandingApi.save(selectedId, fd, true)
      } else {
        await challanBrandingApi.save(selectedId, {
          useCustomBranding: form.useCustomBranding,
          companyName:    form.companyName,
          companyAddress: form.companyAddress,
          gstin:          form.gstin,
          phone:          form.phone,
          email:          form.email,
          website:        form.website,
          termsText:      form.termsText,
        }, false)
      }
      toast.success('Branding profile saved')
      // Refresh to get updated logoUrl
      await handleSelectCustomer(selectedId, selectedName)
      setLogoFile(null)
      setLogoPreview(null)
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to save branding profile')
    } finally {
      setSaving(false)
    }
  }

  const field = (label: string, key: keyof BrandingForm, placeholder = '') => (
    <div>
      <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1">
        {label}
      </label>
      <input
        type="text"
        value={form[key] as string}
        onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
        placeholder={placeholder}
        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
      />
    </div>
  )

  return (
    <div className="space-y-5">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Challan Branding</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Configure white-label branding for Delivery Challan PDFs, per customer.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Customer picker */}
        <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
          <p className="text-sm font-semibold text-gray-700">Select Customer</p>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search customers…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500"
            />
          </div>
          {loadingCustomers ? (
            <div className="flex justify-center py-6">
              <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
            </div>
          ) : (
            <ul className="space-y-1 max-h-[60vh] overflow-y-auto">
              {filteredCustomers.map(c => (
                <li key={c._id}>
                  <button
                    onClick={() => handleSelectCustomer(c._id, c.companyName)}
                    className={`w-full text-left px-3 py-2.5 rounded-lg text-sm transition-colors flex items-center gap-2 ${
                      selectedId === c._id
                        ? 'bg-primary-50 text-primary-700 font-semibold border border-primary-200'
                        : 'hover:bg-gray-50 text-gray-700'
                    }`}
                  >
                    <Building2 className="h-4 w-4 shrink-0 text-gray-400" />
                    <span className="truncate">{c.companyName}</span>
                  </button>
                </li>
              ))}
              {filteredCustomers.length === 0 && (
                <li className="text-xs text-gray-400 text-center py-4">No customers found</li>
              )}
            </ul>
          )}
        </div>

        {/* Branding form */}
        <div className="lg:col-span-2">
          {!selectedId ? (
            <div className="bg-white rounded-xl border border-gray-200 flex items-center justify-center h-64">
              <p className="text-sm text-gray-400">Select a customer to configure branding</p>
            </div>
          ) : loadingProfile ? (
            <div className="bg-white rounded-xl border border-gray-200 flex items-center justify-center h-64">
              <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-5">
              {/* Title + toggle */}
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-base font-bold text-gray-900">{selectedName}</p>
                  <p className="text-xs text-gray-500 mt-0.5">Delivery Challan branding profile</p>
                </div>
                <button
                  onClick={() => setForm(f => ({ ...f, useCustomBranding: !f.useCustomBranding }))}
                  className="flex items-center gap-2 text-sm font-semibold"
                  title={`Custom branding is ${form.useCustomBranding ? 'ON' : 'OFF'}`}
                >
                  {form.useCustomBranding
                    ? <><ToggleRight className="h-6 w-6 text-green-500" /><span className="text-green-600">Custom Branding ON</span></>
                    : <><ToggleLeft className="h-6 w-6 text-gray-400" /><span className="text-gray-400">Custom Branding OFF</span></>}
                </button>
              </div>

              {!form.useCustomBranding && (
                <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-2.5 text-xs text-amber-700">
                  Custom branding is off — ProcurAI's default details will appear on this customer's DCs.
                  Toggle on to override.
                </div>
              )}

              {/* Logo */}
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2">
                  Logo
                </label>
                <div className="flex items-center gap-4">
                  {(logoPreview || form.logoUrl) && (
                    <img
                      src={logoPreview || form.logoUrl}
                      alt="Logo preview"
                      className="h-12 max-w-[140px] object-contain border border-gray-200 rounded-lg bg-gray-50 p-1"
                    />
                  )}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleLogoChange}
                    className="hidden"
                    id="branding-logo-input"
                  />
                  <label
                    htmlFor="branding-logo-input"
                    className="flex items-center gap-2 px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50 cursor-pointer transition-colors"
                  >
                    <Upload className="h-4 w-4" />
                    {form.logoUrl || logoFile ? 'Replace Logo' : 'Upload Logo'}
                  </label>
                  {logoFile && (
                    <span className="text-xs text-gray-500 truncate max-w-[140px]">{logoFile.name}</span>
                  )}
                </div>
                <p className="text-xs text-gray-400 mt-1">JPG, PNG, WebP · max 5 MB</p>
              </div>

              {/* Text fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {field('Company Name', 'companyName', 'e.g. SAMS Enterprises Pvt. Ltd.')}
                {field('GSTIN', 'gstin', 'e.g. 27AABCS1429B1ZB')}
                {field('Phone', 'phone', 'e.g. 9876543210')}
                {field('Email', 'email', 'e.g. billing@sams.com')}
                {field('Website', 'website', 'e.g. www.sams.com')}
              </div>

              {/* Address — full width */}
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1">
                  Company Address
                </label>
                <textarea
                  value={form.companyAddress}
                  onChange={e => setForm(f => ({ ...f, companyAddress: e.target.value }))}
                  placeholder="Full address as it should appear on the DC (can be multi-line)"
                  rows={3}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 resize-none"
                />
              </div>

              {/* Terms text — optional */}
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1">
                  Footer / Terms Text <span className="font-normal text-gray-400 normal-case">(optional)</span>
                </label>
                <textarea
                  value={form.termsText}
                  onChange={e => setForm(f => ({ ...f, termsText: e.target.value }))}
                  placeholder="Optional terms or footer note to appear on the DC PDF"
                  rows={2}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 resize-none"
                />
              </div>

              {/* Save */}
              <div className="flex justify-end pt-1">
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="flex items-center gap-2 px-5 py-2.5 bg-primary-600 hover:bg-primary-700 disabled:opacity-50 text-white text-sm font-semibold rounded-lg transition-colors"
                >
                  {saving
                    ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving…</>
                    : <><Save className="h-4 w-4" /> Save Branding</>}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
