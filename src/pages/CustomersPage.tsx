import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Plus, Search, Edit, Trash2, Package, Users,
  ToggleLeft, ToggleRight, Building2, GitBranch,
  Mail, Phone, MapPin, Calendar, Hash, ChevronDown, ChevronRight
} from 'lucide-react'
import { customersApi } from '@/services/api'
import { Customer } from '@/types'
import { formatDate } from '@/lib/utils'
import { toast } from 'sonner'

type CustomerExt = Customer & {
  customerType: 'main_admin' | 'branch'
  parentCustomerId?: { _id: string; companyName: string } | string | null
  billToAddress?: { city?: string; state?: string }
  settings?: { byvEnabled?: boolean }
  users?: any[]
  locations?: any[]
  customerCode?: string
  cxoLogins?: any[]
  cxoEnabled?: boolean
}

interface CardProps {
  customer: CustomerExt
  isBranch: boolean
  isSelected: boolean
  onSelect: () => void
  onEdit: () => void
  onDelete: () => void
  onUsers: () => void
  onCatalog: () => void
  onToggleBYV: () => void
  getCity: (c: CustomerExt) => string
  getState: (c: CustomerExt) => string
  getParentName: (c: CustomerExt) => string
  branchCount?: number
  isExpanded?: boolean
  onToggleExpand?: () => void
}

function CustomerCard({
  customer, isBranch, isSelected, onSelect, onEdit, onDelete,
  onUsers, onCatalog, onToggleBYV, getCity, getState, getParentName,
  branchCount = 0, isExpanded, onToggleExpand
}: CardProps) {
  const byvOn = !!customer.settings?.byvEnabled
  const userCount = customer.users?.length ?? 0
  const locationCount = customer.locations?.length ?? 0
  const city = getCity(customer)
  const state = getState(customer)

  return (
    <div className={`relative bg-white rounded-xl border transition-all ${
      isSelected ? 'border-primary-400 ring-2 ring-primary-100' : 'border-gray-200 hover:border-gray-300 hover:shadow-sm'
    }`}>
      {isBranch && <div className="absolute left-0 top-0 bottom-0 w-1 bg-purple-400 rounded-l-xl" />}
      <div className={`p-5 ${isBranch ? 'pl-6' : ''}`}>
        {/* Top row */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <input
              type="checkbox"
              checked={isSelected}
              onChange={onSelect}
              className="mt-0.5 rounded border-gray-300 text-primary-600 focus:ring-primary-500 cursor-pointer shrink-0"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-gray-900">{customer.companyName}</span>
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-full shrink-0 ${
                  isBranch ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'
                }`}>
                  {isBranch ? <><GitBranch className="h-3 w-3" />Branch</> : <><Building2 className="h-3 w-3" />Main Client</>}
                </span>
                <span className={`inline-flex px-2 py-0.5 text-xs font-medium rounded-full shrink-0 ${
                  customer.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                }`}>
                  {customer.isActive ? 'Active' : 'Inactive'}
                </span>
                {(customer.cxoLogins?.length ?? 0) > 0 && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-full shrink-0 bg-orange-100 text-orange-700">
                    📊 CXO ({customer.cxoLogins!.length})
                  </span>
                )}
              </div>
              {isBranch && getParentName(customer) && (
                <p className="text-xs text-purple-600 mt-0.5">↳ {getParentName(customer)}</p>
              )}
              {customer.customerCode && (
                <div className="flex items-center gap-1 mt-1">
                  <Hash className="h-3 w-3 text-gray-400" />
                  <span className="text-xs text-gray-400 font-mono">{customer.customerCode}</span>
                </div>
              )}
            </div>
          </div>
          {/* Actions */}
          <div className="flex items-center gap-1 shrink-0">
            <button onClick={onUsers} className="p-1.5 rounded-lg text-purple-500 hover:bg-purple-50 hover:text-purple-700 transition-colors" title="Manage Users">
              <Users className="h-4 w-4" />
            </button>
            <button onClick={onCatalog} className="p-1.5 rounded-lg text-blue-500 hover:bg-blue-50 hover:text-blue-700 transition-colors" title="Manage Catalog">
              <Package className="h-4 w-4" />
            </button>
            <button onClick={onEdit} className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-700 transition-colors" title="Edit">
              <Edit className="h-4 w-4" />
            </button>
            <button onClick={onDelete} className="p-1.5 rounded-lg text-red-400 hover:bg-red-50 hover:text-red-600 transition-colors" title="Delete">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Info grid */}
        <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2">
          <div className="flex items-center gap-2 min-w-0">
            <Mail className="h-3.5 w-3.5 text-gray-400 shrink-0" />
            <span className="text-xs text-gray-600 truncate">{customer.contactDetails?.email || '—'}</span>
          </div>
          <div className="flex items-center gap-2 min-w-0">
            <Phone className="h-3.5 w-3.5 text-gray-400 shrink-0" />
            <span className="text-xs text-gray-600 truncate">{customer.contactDetails?.phone || '—'}</span>
          </div>
          {(city || state) && (
            <div className="flex items-center gap-2 min-w-0">
              <MapPin className="h-3.5 w-3.5 text-gray-400 shrink-0" />
              <span className="text-xs text-gray-600 truncate">{[city, state].filter(Boolean).join(', ')}</span>
            </div>
          )}
          {(customer.gstNumber || (customer as any).gstin) && (
            <div className="flex items-center gap-2 min-w-0">
              <Hash className="h-3.5 w-3.5 text-gray-400 shrink-0" />
              <span className="text-xs text-gray-600 font-mono truncate">{customer.gstNumber || (customer as any).gstin}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 text-xs text-gray-500">
              <Users className="h-3.5 w-3.5" />
              <span>{userCount} user{userCount !== 1 ? 's' : ''}</span>
            </div>
            <div className="flex items-center gap-1 text-xs text-gray-500">
              <MapPin className="h-3.5 w-3.5" />
              <span>{locationCount} location{locationCount !== 1 ? 's' : ''}</span>
            </div>
            <button
              onClick={onToggleBYV}
              title={`BYV is ${byvOn ? 'ON' : 'OFF'} — click to toggle`}
              className="flex items-center gap-1 text-xs font-medium"
            >
              {byvOn
                ? <><ToggleRight className="h-4 w-4 text-green-500" /><span className="text-green-600">BYV</span></>
                : <><ToggleLeft className="h-4 w-4 text-gray-400" /><span className="text-gray-400">BYV</span></>}
            </button>
            {/* Branch expand toggle */}
            {!isBranch && onToggleExpand && (
              <button
                onClick={onToggleExpand}
                className={`flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full transition-colors ${
                  isExpanded
                    ? 'bg-purple-100 text-purple-700'
                    : 'bg-gray-100 text-gray-500 hover:bg-purple-50 hover:text-purple-600'
                }`}
              >
                {isExpanded ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
                {branchCount} branch{branchCount !== 1 ? 'es' : ''}
              </button>
            )}
          </div>
          <div className="flex items-center gap-1 text-xs text-gray-400">
            <Calendar className="h-3.5 w-3.5" />
            <span>{formatDate(customer.createdAt)}</span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function CustomersPage() {
  const navigate = useNavigate()
  const [customers, setCustomers] = useState<CustomerExt[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [pages, setPages] = useState(0)
  const [deleteCustomerId, setDeleteCustomerId] = useState<string | null>(null)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [bulkDeleteConfirm, setBulkDeleteConfirm] = useState(false)
  const [bulkDeleting, setBulkDeleting] = useState(false)
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set())

  const fetchCustomers = useCallback(async () => {
    try {
      setLoading(true)
      const response = await customersApi.getAll({ page, limit: 10, search: search || undefined })
      const data = response.data
      const raw: CustomerExt[] = data.customers || []
      setCustomers(raw)
      setTotal(data.pagination?.total || 0)
      setPages(data.pagination?.pages || 0)
      setSelectedIds(new Set())
    } catch {
      toast.error('Failed to fetch customers')
    } finally {
      setLoading(false)
    }
  }, [page, search])

  // Derived grouping
  const mains = customers.filter(c => c.customerType !== 'branch')
  const branchMap = customers.reduce<Record<string, CustomerExt[]>>((acc, c) => {
    if (c.customerType !== 'branch') return acc
    const pid = typeof c.parentCustomerId === 'object' ? c.parentCustomerId?._id : c.parentCustomerId as string
    if (!pid) return acc
    acc[pid] = [...(acc[pid] || []), c]
    return acc
  }, {})
  const orphanBranches = customers.filter(c => {
    if (c.customerType !== 'branch') return false
    const pid = typeof c.parentCustomerId === 'object' ? c.parentCustomerId?._id : c.parentCustomerId as string
    return !pid || !mains.find(m => m._id === pid)
  })

  const toggleExpand = (id: string) => {
    setExpandedIds(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  useEffect(() => { fetchCustomers() }, [fetchCustomers])

  const handleDelete = async (customerId: string) => {
    try {
      await customersApi.delete(customerId)
      toast.success('Customer deleted successfully')
      setDeleteCustomerId(null)
      fetchCustomers()
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to delete customer')
    }
  }

  const handleToggleBYV = async (customerId: string, current: boolean) => {
    try {
      await customersApi.toggleBYV(customerId, !current)
      toast.success(`BYV ${!current ? 'enabled' : 'disabled'}`)
      fetchCustomers()
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to update BYV')
    }
  }

  const allSelected = customers.length > 0 && customers.every(c => selectedIds.has(c._id))
  const someSelected = customers.some(c => selectedIds.has(c._id))
  const visibleCustomers = [...mains, ...orphanBranches]

  const toggleSelectAll = () => {
    setSelectedIds(prev => {
      const next = new Set(prev)
      if (allSelected) customers.forEach(c => next.delete(c._id))
      else customers.forEach(c => next.add(c._id))
      return next
    })
  }

  const toggleSelectOne = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const handleBulkDelete = async () => {
    setBulkDeleting(true)
    const ids = Array.from(selectedIds)
    let ok = 0, fail = 0
    await Promise.allSettled(ids.map(async id => {
      try { await customersApi.delete(id); ok++ } catch { fail++ }
    }))
    setBulkDeleting(false)
    setBulkDeleteConfirm(false)
    setSelectedIds(new Set())
    if (ok > 0) toast.success(`${ok} customer${ok > 1 ? 's' : ''} deleted`)
    if (fail > 0) toast.error(`${fail} could not be deleted`)
    fetchCustomers()
  }

  const getCity = (c: CustomerExt) =>
    c.billToAddress?.city || c.addresses?.billing?.city || ''
  const getState = (c: CustomerExt) =>
    c.billToAddress?.state || c.addresses?.billing?.state || ''
  const getParentName = (c: CustomerExt) =>
    typeof c.parentCustomerId === 'object' ? c.parentCustomerId?.companyName : ''

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap gap-3 items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Customers</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {total > 0 ? `${total} customer${total !== 1 ? 's' : ''} total` : 'Manage customer accounts'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => navigate('/customers/bulk-upload')} className="btn-secondary text-sm">
            Bulk Upload
          </button>
          <button onClick={() => navigate('/customers/create')} className="btn-primary flex items-center gap-2 text-sm">
            <Plus className="h-4 w-4" />
            Add Customer
          </button>
        </div>
      </div>

      {/* Bulk action bar */}
      {selectedIds.size > 0 && (
        <div className="flex items-center gap-4 px-4 py-2.5 bg-red-50 border border-red-200 rounded-lg">
          <span className="text-sm font-semibold text-red-700">
            {selectedIds.size} selected
          </span>
          <button
            onClick={() => setBulkDeleteConfirm(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-lg transition-colors"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete Selected
          </button>
          <button onClick={() => setSelectedIds(new Set())} className="text-sm text-red-600 hover:text-red-800">
            Clear
          </button>
        </div>
      )}

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
        <input
          type="text"
          placeholder="Search by name, code or GST..."
          value={search}
          onChange={e => { setSearch(e.target.value); setPage(1) }}
          className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-xl bg-white focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm shadow-sm"
        />
      </div>

      {/* Select-all row */}
      {!loading && customers.length > 0 && (
        <div className="flex items-center gap-2 px-1">
          <input
            type="checkbox"
            checked={allSelected}
            ref={el => { if (el) el.indeterminate = someSelected && !allSelected }}
            onChange={toggleSelectAll}
            className="rounded border-gray-300 text-primary-600 focus:ring-primary-500 cursor-pointer"
          />
          <span className="text-xs text-gray-500">Select all on this page</span>
        </div>
      )}


      {/* Cards */}
      {loading ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
        </div>
      ) : customers.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-gray-400">
          <Building2 className="h-12 w-12 mb-3 opacity-30" />
          <p className="text-sm font-medium">No customers found</p>
          {search && <p className="text-xs mt-1">Try a different search term</p>}
        </div>
      ) : (
        <div className="space-y-3">
          {visibleCustomers.map(customer => {
            const isBranch = customer.customerType === 'branch'
            const branches = branchMap[customer._id] || []
            const isExpanded = expandedIds.has(customer._id)
            return (
              <div key={customer._id}>
                <CustomerCard
                  customer={customer}
                  isBranch={isBranch}
                  isSelected={selectedIds.has(customer._id)}
                  onSelect={() => toggleSelectOne(customer._id)}
                  onEdit={() => navigate(`/customers/edit/${customer._id}`)}
                  onDelete={() => setDeleteCustomerId(customer._id)}
                  onUsers={() => navigate(`/customers/${customer._id}/users`)}
                  onCatalog={() => navigate(`/customers/${customer._id}/catalog`)}
                  onToggleBYV={() => handleToggleBYV(customer._id, !!customer.settings?.byvEnabled)}
                  getCity={getCity}
                  getState={getState}
                  getParentName={getParentName}
                  branchCount={branches.length}
                  isExpanded={isExpanded}
                  onToggleExpand={branches.length > 0 ? () => toggleExpand(customer._id) : undefined}
                />
                {/* Branches — shown when expanded */}
                {!isBranch && isExpanded && branches.length > 0 && (
                  <div className="mt-2 ml-6 space-y-2 border-l-2 border-purple-200 pl-4">
                    {branches.map(branch => (
                      <CustomerCard
                        key={branch._id}
                        customer={branch}
                        isBranch
                        isSelected={selectedIds.has(branch._id)}
                        onSelect={() => toggleSelectOne(branch._id)}
                        onEdit={() => navigate(`/customers/edit/${branch._id}`)}
                        onDelete={() => setDeleteCustomerId(branch._id)}
                        onUsers={() => navigate(`/customers/${branch._id}/users`)}
                        onCatalog={() => navigate(`/customers/${branch._id}/catalog`)}
                        onToggleBYV={() => handleToggleBYV(branch._id, !!branch.settings?.byvEnabled)}
                        getCity={getCity}
                        getState={getState}
                        getParentName={getParentName}
                      />
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Pagination */}
      {pages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <p className="text-sm text-gray-500">
            Showing {((page - 1) * 10) + 1}–{Math.min(page * 10, total)} of {total}
          </p>
          <div className="flex gap-2">
            <button onClick={() => setPage(p => p - 1)} disabled={page === 1} className="btn-secondary text-sm disabled:opacity-40">
              Previous
            </button>
            <button onClick={() => setPage(p => p + 1)} disabled={page === pages} className="btn-secondary text-sm disabled:opacity-40">
              Next
            </button>
          </div>
        </div>
      )}

      {/* Delete modal */}
      {deleteCustomerId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 w-full max-w-sm shadow-xl">
            <h2 className="text-lg font-bold text-gray-900 mb-2">Delete Customer</h2>
            <p className="text-sm text-gray-600 mb-6">This action cannot be undone. All associated users will also be removed.</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteCustomerId(null)} className="btn-secondary flex-1 text-sm">Cancel</button>
              <button onClick={() => handleDelete(deleteCustomerId)} className="flex-1 bg-red-600 hover:bg-red-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk delete modal */}
      {bulkDeleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 w-full max-w-sm shadow-xl">
            <h2 className="text-lg font-bold text-gray-900 mb-2">Delete {selectedIds.size} Customers</h2>
            <p className="text-sm text-gray-600 mb-1">
              You are about to permanently delete <strong>{selectedIds.size} customer{selectedIds.size > 1 ? 's' : ''}</strong>.
            </p>
            <p className="text-xs text-red-600 mb-6">All associated users will also be deleted.</p>
            <div className="flex gap-3">
              <button onClick={() => setBulkDeleteConfirm(false)} disabled={bulkDeleting} className="btn-secondary flex-1 text-sm disabled:opacity-50">
                Cancel
              </button>
              <button onClick={handleBulkDelete} disabled={bulkDeleting} className="flex-1 bg-red-600 hover:bg-red-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
                {bulkDeleting
                  ? <><div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />Deleting...</>
                  : `Delete ${selectedIds.size}`
                }
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
