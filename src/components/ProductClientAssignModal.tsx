import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { X, Search, Users, Building2, GitBranch } from 'lucide-react'
import { toast } from 'sonner'
import { productsApi } from '@/services/api'

interface Client {
  _id: string
  companyName: string
  customerCode: string
  customerType: 'main_admin' | 'branch'
  parentCustomerId?: string | null
  branchName?: string
  isAssigned: boolean
}

interface Props {
  productId: string
  productName: string
  onClose: () => void
  onSaved: (productId: string, assignedCount: number) => void
}

export default function ProductClientAssignModal({ productId, productName, onClose, onSaved }: Props) {
  const [clients, setClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<Set<string>>(new Set())

  useEffect(() => {
    productsApi.getClients(productId)
      .then(res => {
        const data: Client[] = res.data.clients || []
        setClients(data)
        setSelected(new Set(data.filter(c => c.isAssigned).map(c => c._id)))
      })
      .catch(() => toast.error('Failed to load clients'))
      .finally(() => setLoading(false))
  }, [productId])

  const toggle = (id: string) => {
    setSelected(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const toggleGroup = (ids: string[]) => {
    const allChecked = ids.every(id => selected.has(id))
    setSelected(prev => {
      const next = new Set(prev)
      ids.forEach(id => allChecked ? next.delete(id) : next.add(id))
      return next
    })
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const originalAssigned = new Set(clients.filter(c => c.isAssigned).map(c => c._id))
      const toAssign = [...selected].filter(id => !originalAssigned.has(id))
      const toUnassign = [...originalAssigned].filter(id => !selected.has(id))

      if (toAssign.length) await productsApi.assignClients(productId, toAssign)
      if (toUnassign.length) await productsApi.unassignClients(productId, toUnassign)

      toast.success('Client visibility updated')
      onSaved(productId, selected.size)
      onClose()
    } catch {
      toast.error('Failed to save changes')
    } finally {
      setSaving(false)
    }
  }

  // Build grouped structure
  const searchLower = search.toLowerCase()
  const mains = clients.filter(c => c.customerType !== 'branch')
  const branchMap = clients.reduce<Record<string, Client[]>>((acc, c) => {
    if (c.customerType !== 'branch' || !c.parentCustomerId) return acc
    const pid = c.parentCustomerId.toString()
    acc[pid] = [...(acc[pid] || []), c]
    return acc
  }, {})

  // Filter: include a main if it or any of its branches match search
  const filteredMains = mains.filter(m => {
    if (!search) return true
    const branches = branchMap[m._id] || []
    return (
      m.companyName.toLowerCase().includes(searchLower) ||
      m.customerCode?.toLowerCase().includes(searchLower) ||
      branches.some(b =>
        b.companyName.toLowerCase().includes(searchLower) ||
        b.branchName?.toLowerCase().includes(searchLower) ||
        b.customerCode?.toLowerCase().includes(searchLower)
      )
    )
  })

  // Orphan branches (no matching main in list)
  const orphanBranches = clients.filter(c => {
    if (c.customerType !== 'branch') return false
    const pid = c.parentCustomerId?.toString()
    return !pid || !mains.find(m => m._id === pid)
  }).filter(b =>
    !search ||
    b.companyName.toLowerCase().includes(searchLower) ||
    b.branchName?.toLowerCase().includes(searchLower) ||
    b.customerCode?.toLowerCase().includes(searchLower)
  )

  const totalVisible = filteredMains.length + orphanBranches.length
  const allVisibleIds = [
    ...filteredMains.map(m => m._id),
    ...filteredMains.flatMap(m => {
      const branches = branchMap[m._id] || []
      return branches
        .filter(b =>
          !search ||
          b.companyName.toLowerCase().includes(searchLower) ||
          b.branchName?.toLowerCase().includes(searchLower) ||
          b.customerCode?.toLowerCase().includes(searchLower) ||
          m.companyName.toLowerCase().includes(searchLower)
        )
        .map(b => b._id)
    }),
    ...orphanBranches.map(b => b._id)
  ]
  const allVisibleSelected = allVisibleIds.length > 0 && allVisibleIds.every(id => selected.has(id))

  return createPortal(
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[60]">
      <div className="bg-white rounded-lg w-full max-w-lg shadow-xl flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b">
          <div>
            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <Users className="h-5 w-5 text-primary-600" />
              Manage Client Visibility
            </h2>
            <p className="text-sm text-gray-500 mt-0.5 truncate max-w-sm">{productName}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Search */}
        <div className="p-4 border-b">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search clients or branches..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            />
          </div>
        </div>

        {/* List */}
        <div className="overflow-y-auto flex-1 p-2">
          {loading ? (
            <div className="flex justify-center py-10">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-600" />
            </div>
          ) : totalVisible === 0 ? (
            <p className="text-center text-gray-500 py-10 text-sm">No clients found</p>
          ) : (
            <div className="space-y-1">
              {/* Select all */}
              <label className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allVisibleSelected}
                  onChange={() => toggleGroup(allVisibleIds)}
                  className="rounded border-gray-300 text-primary-600 focus:ring-primary-500 h-4 w-4"
                />
                <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Select All</span>
              </label>

              <div className="border-t border-gray-100 pt-1" />

              {/* Main clients with branches */}
              {filteredMains.map(main => {
                const branches = (branchMap[main._id] || []).filter(b =>
                  !search ||
                  b.companyName.toLowerCase().includes(searchLower) ||
                  b.branchName?.toLowerCase().includes(searchLower) ||
                  b.customerCode?.toLowerCase().includes(searchLower) ||
                  main.companyName.toLowerCase().includes(searchLower)
                )
                const groupIds = [main._id, ...branches.map(b => b._id)]
                const groupAllChecked = groupIds.every(id => selected.has(id))

                return (
                  <div key={main._id}>
                    {/* Main client row */}
                    <label className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-gray-50 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={groupAllChecked}
                        onChange={() => toggleGroup(groupIds)}
                        className="rounded border-gray-300 text-primary-600 focus:ring-primary-500 h-4 w-4 shrink-0"
                      />
                      <Building2 className="h-4 w-4 text-blue-500 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-gray-900 truncate">{main.companyName}</span>
                          <span className="text-xs px-1.5 py-0.5 bg-blue-100 text-blue-700 rounded-full shrink-0">HQ</span>
                          {selected.has(main._id) && !groupAllChecked && (
                            <span className="text-xs text-gray-400 shrink-0">HQ only</span>
                          )}
                        </div>
                        <span className="text-xs text-gray-400 font-mono">{main.customerCode}</span>
                      </div>
                      {/* Individual HQ checkbox */}
                      <input
                        type="checkbox"
                        checked={selected.has(main._id)}
                        onChange={e => { e.stopPropagation(); toggle(main._id) }}
                        onClick={e => e.stopPropagation()}
                        className="rounded border-gray-300 text-primary-600 focus:ring-primary-500 h-4 w-4 shrink-0"
                        title="Toggle HQ only"
                      />
                    </label>

                    {/* Branch rows */}
                    {branches.map(branch => (
                      <label
                        key={branch._id}
                        className="flex items-center gap-3 pl-10 pr-3 py-2 rounded-lg hover:bg-purple-50 cursor-pointer ml-2 border-l-2 border-purple-100"
                      >
                        <input
                          type="checkbox"
                          checked={selected.has(branch._id)}
                          onChange={() => toggle(branch._id)}
                          className="rounded border-gray-300 text-primary-600 focus:ring-primary-500 h-4 w-4 shrink-0"
                        />
                        <GitBranch className="h-3.5 w-3.5 text-purple-400 shrink-0" />
                        <div className="flex-1 min-w-0">
                          <span className="text-sm text-gray-700 truncate block">
                            {branch.branchName || branch.companyName}
                          </span>
                          <span className="text-xs text-gray-400 font-mono">{branch.customerCode}</span>
                        </div>
                      </label>
                    ))}
                  </div>
                )
              })}

              {/* Orphan branches */}
              {orphanBranches.map(branch => (
                <label
                  key={branch._id}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-purple-50 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={selected.has(branch._id)}
                    onChange={() => toggle(branch._id)}
                    className="rounded border-gray-300 text-primary-600 focus:ring-primary-500 h-4 w-4 shrink-0"
                  />
                  <GitBranch className="h-4 w-4 text-purple-400 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <span className="text-sm text-gray-700 truncate block">{branch.branchName || branch.companyName}</span>
                    <span className="text-xs text-gray-400 font-mono">{branch.customerCode}</span>
                  </div>
                </label>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t flex items-center justify-between">
          <span className="text-sm text-gray-500">{selected.size} selected</span>
          <div className="flex gap-2">
            <button onClick={onClose} className="btn-secondary">Cancel</button>
            <button onClick={handleSave} disabled={saving} className="btn-primary disabled:opacity-50">
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </div>
      </div>
    </div>
  , document.body)
}
