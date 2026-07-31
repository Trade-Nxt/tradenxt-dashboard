import { useEffect, useState } from 'react'
import { api } from '@/services/api'
import { Settings, Trash2, Plus, Pencil, Check, X, ChevronDown, ChevronRight, Building2, GitBranch } from 'lucide-react'
import ConfirmPopup from '@/components/ui/ConfirmPopup'

const PAYMENT_TERMS_OPTIONS = [
  { value: 'Immediate', label: 'Immediate Payment' },
  { value: 'Net 15', label: 'NET 15' },
  { value: 'Net 30', label: 'NET 30' },
  { value: 'Net 45', label: 'NET 45' },
  { value: 'Net 60', label: 'NET 60' },
]

interface GroupedSetting {
  hq: { _id: string; companyName: string }
  hqSetting: any | null
  branchSettings: any[]
}

export default function InvoiceSettingsPage() {
  const [settings, setSettings] = useState<any[]>([])
  const [customers, setCustomers] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editTerms, setEditTerms] = useState('')
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set())

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [saveError, setSaveError] = useState('')
  const [editError, setEditError] = useState('')

  // Form state
  const [selectedCustomer, setSelectedCustomer] = useState('')
  const [selectedTerms, setSelectedTerms] = useState('')

  const fetchSettings = async () => {
    try {
      const res = await api.get('/invoice-settings')
      setSettings(res.data.data || [])
    } catch (e) { console.error(e) }
  }

  const fetchCustomers = async () => {
    try {
      const res = await api.get('/customers', { params: { limit: 500 } })
      setCustomers(res.data.customers || [])
    } catch (e) { console.error(e) }
  }

  useEffect(() => {
    Promise.all([fetchSettings(), fetchCustomers()]).then(() => setLoading(false))
  }, [])

  const handleSave = async () => {
    if (!selectedCustomer || !selectedTerms) return
    setSaving(true)
    setSaveError('')
    try {
      await api.post('/invoice-settings', {
        customerId: selectedCustomer,
        paymentTerms: selectedTerms
      })
      await fetchSettings()
      setSelectedCustomer('')
      setSelectedTerms('')
    } catch (e: any) {
      setSaveError(e.response?.data?.error || 'Failed to save')
    }
    setSaving(false)
  }

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/invoice-settings/${id}`)
      await fetchSettings()
    } catch (e) { console.error(e) }
    setConfirmDeleteId(null)
  }

  const handleEdit = (s: any) => {
    setEditingId(s._id)
    setEditTerms(s.paymentTerms)
  }

  const handleEditSave = async (s: any) => {
    if (!editTerms) return
    setSaving(true)
    setEditError('')
    try {
      await api.post('/invoice-settings', {
        customerId: s.customerId?._id || s.customerId,
        paymentTerms: editTerms
      })
      await fetchSettings()
      setEditingId(null)
      setEditTerms('')
    } catch (e: any) {
      setEditError(e.response?.data?.error || 'Failed to update')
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

  const toggleExpand = (id: string) => {
    setExpandedIds(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  // Group settings by parent company
  const grouped: GroupedSetting[] = (() => {
    const map = new Map<string, GroupedSetting>()

    for (const s of settings) {
      const cust = s.customerId
      if (!cust) continue

      if (cust.customerType === 'branch') {
        const parent = cust.parentCustomerId
        const hqId = typeof parent === 'object' ? parent?._id : parent
        const hqName = typeof parent === 'object' ? parent?.companyName : '—'
        if (!hqId) continue
        if (!map.has(hqId)) {
          map.set(hqId, { hq: { _id: hqId, companyName: hqName }, hqSetting: null, branchSettings: [] })
        }
        map.get(hqId)!.branchSettings.push(s)
      } else {
        const hqId = cust._id
        if (!map.has(hqId)) {
          map.set(hqId, { hq: { _id: hqId, companyName: cust.companyName }, hqSetting: null, branchSettings: [] })
        }
        map.get(hqId)!.hqSetting = s
      }
    }

    return Array.from(map.values())
  })()

  // Filter out customers that already have a setting
  const configuredIds = new Set(settings.map((s: any) => (s.customerId?._id || s.customerId)?.toString()))
  const availableCustomers = customers.filter(c => !configuredIds.has(c._id?.toString()))

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
      </div>
    )
  }

  const renderSettingRow = (s: any, isBranch: boolean) => {
    const cust = s.customerId
    return (
      <tr key={s._id} className="hover:bg-gray-50">
        <td className="px-6 py-4 text-sm font-medium text-gray-900">
          <div className="flex items-center gap-2">
            {isBranch && <GitBranch className="h-3.5 w-3.5 text-purple-500 shrink-0" />}
            {!isBranch && <Building2 className="h-3.5 w-3.5 text-indigo-500 shrink-0" />}
            <span>{cust?.branchName || cust?.companyName || '—'}</span>
          </div>
        </td>
        <td className="px-6 py-4">
          <span className={`inline-flex px-2 py-0.5 text-xs font-semibold rounded-full ${
            isBranch ? 'bg-orange-100 text-orange-700' : 'bg-indigo-100 text-indigo-700'
          }`}>
            {isBranch ? 'Branch' : 'HQ'}
          </span>
        </td>
        <td className="px-6 py-4">
          {editingId === s._id ? (
            <div>
              <select
                value={editTerms}
                onChange={(e) => setEditTerms(e.target.value)}
                className="px-2 py-1 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500"
              >
                {PAYMENT_TERMS_OPTIONS.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
              {editError && <p className="text-xs text-red-600 mt-1">{editError}</p>}
            </div>
          ) : (
            <span className="inline-flex px-2.5 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
              {getTermsLabel(s.paymentTerms)}
            </span>
          )}
        </td>
        <td className="px-6 py-4 text-sm text-gray-600">
          {getDaysFromTerms(editingId === s._id ? editTerms : s.paymentTerms) === 0
            ? 'Immediate on delivery'
            : `Every ${getDaysFromTerms(editingId === s._id ? editTerms : s.paymentTerms)} days — consolidated invoice`}
        </td>
        <td className="px-6 py-4 text-right">
          <div className="flex justify-end gap-2">
            {editingId === s._id ? (
              <>
                <button onClick={() => handleEditSave(s)} disabled={saving} className="text-green-600 hover:text-green-800" title="Save">
                  <Check className="h-4 w-4" />
                </button>
                <button onClick={() => { setEditingId(null); setEditTerms(''); setEditError('') }} className="text-gray-500 hover:text-gray-700" title="Cancel">
                  <X className="h-4 w-4" />
                </button>
              </>
            ) : (
              <>
                <button onClick={() => handleEdit(s)} className="text-primary-600 hover:text-primary-800" title="Edit">
                  <Pencil className="h-4 w-4" />
                </button>
                <button onClick={() => setConfirmDeleteId(s._id)} className="text-red-500 hover:text-red-700" title="Delete">
                  <Trash2 className="h-4 w-4" />
                </button>
              </>
            )}
          </div>
        </td>
      </tr>
    )
  }

  return (
    <div className="space-y-6">
      {confirmDeleteId && (
        <ConfirmPopup
          message="Remove this invoice setting? This cannot be undone."
          confirmLabel="Remove"
          onConfirm={() => handleDelete(confirmDeleteId)}
          onCancel={() => setConfirmDeleteId(null)}
        />
      )}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Invoice Settings</h1>
        <p className="text-gray-600">Configure invoice payment terms per client (HQ or branch). Each branch can have its own setting; if not set, it inherits from HQ.</p>
      </div>

      {/* Add New Setting */}
      <div className="card p-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
          <Plus className="h-5 w-5" /> Add Invoice Setting
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Client / Branch</label>
            <select
              value={selectedCustomer}
              onChange={(e) => setSelectedCustomer(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
            >
              <option value="">Select Client / Branch</option>
              {availableCustomers.map((c: any) => (
                <option key={c._id} value={c._id}>
                  {c.companyName}{c.customerType === 'branch' ? ` (Branch: ${c.branchName || c.branchCode || ''})` : ' (HQ)'}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Payment Terms</label>
            <select
              value={selectedTerms}
              onChange={(e) => setSelectedTerms(e.target.value)}
              disabled={!selectedCustomer}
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
              disabled={!selectedCustomer || !selectedTerms || saving}
              className="w-full px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
            >
              {saving ? 'Saving...' : 'Save Setting'}
            </button>
          </div>
        </div>
        {saveError && <p className="text-sm text-red-600 mt-3">{saveError}</p>}
      </div>

      {/* Grouped Settings */}
      <div className="card">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
            <Settings className="h-5 w-5" /> Active Settings ({settings.length})
          </h2>
        </div>

        {grouped.length === 0 ? (
          <div className="px-6 py-8 text-center text-gray-500">
            No invoice settings configured yet. Add a setting above.
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {grouped.map(group => {
              const isExpanded = expandedIds.has(group.hq._id)
              const totalInGroup = (group.hqSetting ? 1 : 0) + group.branchSettings.length
              const hqTerms = group.hqSetting ? getTermsLabel(group.hqSetting.paymentTerms) : null

              return (
                <div key={group.hq._id}>
                  {/* Group header */}
                  <div
                    className="flex items-center gap-4 px-6 py-4 cursor-pointer hover:bg-gray-50 select-none transition-colors"
                    onClick={() => toggleExpand(group.hq._id)}
                  >
                    {isExpanded
                      ? <ChevronDown className="h-5 w-5 text-gray-400" />
                      : <ChevronRight className="h-5 w-5 text-gray-400" />
                    }
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 flex-wrap">
                        <div className="flex items-center gap-2">
                          <Building2 className="h-4.5 w-4.5 text-indigo-500" />
                          <span className="text-sm font-semibold text-gray-900">{group.hq.companyName}</span>
                        </div>
                        <span className="inline-flex px-2 py-0.5 text-xs font-medium rounded-full bg-gray-100 text-gray-600">
                          {totalInGroup} setting{totalInGroup !== 1 ? 's' : ''}
                        </span>
                        {group.branchSettings.length > 0 && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-full bg-purple-100 text-purple-700">
                            <GitBranch className="h-3 w-3" />
                            {group.branchSettings.length} branch{group.branchSettings.length !== 1 ? 'es' : ''}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-4 mt-1.5">
                        {hqTerms && (
                          <span className="text-xs text-gray-500">
                            HQ: <span className="font-medium text-blue-700">{hqTerms}</span>
                          </span>
                        )}
                        {group.branchSettings.length > 0 && (
                          <span className="text-xs text-gray-500">
                            Branches: {group.branchSettings.map((bs, i) => (
                              <span key={bs._id}>
                                {i > 0 && ', '}
                                <span className="font-medium text-gray-700">{bs.customerId?.branchName || '—'}</span>
                                {' '}
                                <span className="text-purple-600">({getTermsLabel(bs.paymentTerms)})</span>
                              </span>
                            ))}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Expanded content — HQ + branches table */}
                  {isExpanded && (
                    <div className="overflow-x-auto border-t border-gray-100 bg-gray-50/50">
                      <table className="min-w-full divide-y divide-gray-100">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase w-1/4">Name</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase w-20">Type</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase w-32">Payment Terms</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Billing Cycle</th>
                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase w-24">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-100">
                          {group.hqSetting && renderSettingRow(group.hqSetting, false)}
                          {group.branchSettings.map(bs => renderSettingRow(bs, true))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Info Card */}
      <div className="card p-5 bg-blue-50 border-blue-200">
        <h3 className="text-sm font-semibold text-blue-900 mb-2">How it works</h3>
        <ul className="text-sm text-blue-800 space-y-1 list-disc list-inside">
          <li><strong>Immediate Payment:</strong> Invoice generated per order upon delivery, due immediately.</li>
          <li><strong>NET 15/30/45/60:</strong> All delivered orders within the period are consolidated into one invoice at the end of the billing cycle.</li>
          <li>Each branch can have its own invoice setting. If a branch has no setting, it inherits from the HQ.</li>
          <li>Payment terms are also set during customer onboarding (Settings step).</li>
        </ul>
      </div>
    </div>
  )
}
