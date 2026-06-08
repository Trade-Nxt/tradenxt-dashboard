import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Search, Edit, Trash2, Package, Users, ToggleLeft, ToggleRight } from 'lucide-react'
import { customersApi } from '@/services/api'
import { Customer } from '@/types'
import { formatDate } from '@/lib/utils'
import { toast } from 'sonner'

export default function CustomersPage() {
  const navigate = useNavigate()
  const [customers, setCustomers] = useState<Customer[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [pages, setPages] = useState(0)
  const [deleteCustomerId, setDeleteCustomerId] = useState<string | null>(null)

  // Multi-select state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [bulkDeleteConfirm, setBulkDeleteConfirm] = useState(false)
  const [bulkDeleting, setBulkDeleting] = useState(false)

  const fetchCustomers = async () => {
    try {
      setLoading(true)
      const response = await customersApi.getAll({ 
        page, 
        limit: 10, 
        search: search || undefined 
      })
      
      console.log('API Response:', response.data)
      
      const data = response.data
      const raw = data.customers || []
      // Group: main clients first, each followed by their branches
      const mains = raw.filter((c: any) => c.customerType !== 'branch')
      const branches = raw.filter((c: any) => c.customerType === 'branch')
      const grouped: Customer[] = []
      for (const main of mains) {
        grouped.push(main)
        grouped.push(...branches.filter((b: any) => {
          const parentId = typeof b.parentCustomerId === 'object' ? b.parentCustomerId?._id : b.parentCustomerId
          return parentId === main._id
        }))
      }
      // Append orphan branches (no matching parent on this page)
      const usedIds = new Set(grouped.map(c => c._id))
      grouped.push(...branches.filter(b => !usedIds.has(b._id)))
      setCustomers(grouped)
      setTotal(data.pagination?.total || 0)
      setPages(data.pagination?.pages || 0)
      // Clear selection when data reloads
      setSelectedIds(new Set())
    } catch (error) {
      console.error('Failed to fetch customers:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchCustomers()
  }, [page, search])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    setPage(1)
    fetchCustomers()
  }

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
      toast.success(`BYV ${!current ? 'enabled' : 'disabled'} for this customer`)
      fetchCustomers()
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to update BYV setting')
    }
  }

  // ── Selection helpers ──────────────────────────────────────────────────
  const allOnPageSelected = customers.length > 0 && customers.every(c => selectedIds.has(c._id))
  const someOnPageSelected = customers.some(c => selectedIds.has(c._id))

  const toggleSelectAll = () => {
    if (allOnPageSelected) {
      // Deselect all on this page
      setSelectedIds(prev => {
        const next = new Set(prev)
        customers.forEach(c => next.delete(c._id))
        return next
      })
    } else {
      // Select all on this page
      setSelectedIds(prev => {
        const next = new Set(prev)
        customers.forEach(c => next.add(c._id))
        return next
      })
    }
  }

  const toggleSelectOne = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const clearSelection = () => setSelectedIds(new Set())

  // ── Bulk delete ────────────────────────────────────────────────────────
  const handleBulkDelete = async () => {
    setBulkDeleting(true)
    const ids = Array.from(selectedIds)
    let successCount = 0
    let failCount = 0

    await Promise.allSettled(
      ids.map(async (id) => {
        try {
          await customersApi.delete(id)
          successCount++
        } catch {
          failCount++
        }
      })
    )

    setBulkDeleting(false)
    setBulkDeleteConfirm(false)
    clearSelection()

    if (successCount > 0) toast.success(`${successCount} customer${successCount > 1 ? 's' : ''} deleted successfully`)
    if (failCount > 0) toast.error(`${failCount} customer${failCount > 1 ? 's' : ''} could not be deleted`)

    fetchCustomers()
  }

  const colSpanCount = 8 // checkbox + 7 original columns

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Customers</h1>
          <p className="text-gray-600">Manage customer accounts and information</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => navigate('/customers/create')}
            className="btn-primary flex items-center gap-2"
          >
            <Plus className="h-4 w-4" />
            Add Customer
          </button>
          <button
            onClick={() => navigate('/customers/bulk-upload')}
            className="btn-secondary flex items-center gap-2"
          >
            Bulk Upload
          </button>
        </div>
      </div>

      {/* Bulk action bar — only visible when items are selected */}
      {selectedIds.size > 0 && (
        <div className="flex items-center gap-4 px-4 py-3 bg-red-50 border border-red-200 rounded-lg">
          <span className="text-sm font-semibold text-red-700">
            {selectedIds.size} customer{selectedIds.size > 1 ? 's' : ''} selected
          </span>
          <button
            onClick={() => setBulkDeleteConfirm(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold rounded-lg transition-colors"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete Selected
          </button>
          <button
            onClick={clearSelection}
            className="text-sm text-red-600 hover:text-red-800 font-medium"
          >
            Clear selection
          </button>
        </div>
      )}

      {/* Search */}
      <div className="card p-4">
        <form onSubmit={handleSearch} className="flex gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search customers..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              />
            </div>
          </div>
          <button type="submit" className="btn-primary">
            Search
          </button>
        </form>
      </div>

      {/* Customers Table */}
      <div className="card">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                {/* Select-all checkbox */}
                <th className="px-4 py-3 w-10">
                  <input
                    type="checkbox"
                    checked={allOnPageSelected}
                    ref={el => { if (el) el.indeterminate = someOnPageSelected && !allOnPageSelected }}
                    onChange={toggleSelectAll}
                    className="rounded border-gray-300 text-primary-600 focus:ring-primary-500 cursor-pointer"
                    title="Select all on this page"
                  />
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Customer
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Contact
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  GST Number
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  BYV
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Created
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={colSpanCount} className="px-6 py-4 text-center">
                    <div className="flex justify-center">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-600"></div>
                    </div>
                  </td>
                </tr>
              ) : customers.length === 0 ? (
                <tr>
                  <td colSpan={colSpanCount} className="px-6 py-4 text-center text-gray-500">
                    No customers found
                  </td>
                </tr>
              ) : (
                customers.map((customer) => {
                  const isSelected = selectedIds.has(customer._id)
                  return (
                    <tr
                      key={customer._id}
                      className={`hover:bg-gray-50 ${isSelected ? 'bg-red-50' : ''}`}
                    >
                      {/* Row checkbox */}
                      <td className="px-4 py-4 w-10">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectOne(customer._id)}
                          className="rounded border-gray-300 text-primary-600 focus:ring-primary-500 cursor-pointer"
                        />
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-gray-900">
                              {customer.companyName || customer.name}
                            </span>
                            <span className={`inline-flex px-1.5 py-0.5 text-xs font-semibold rounded ${
                              (customer as any).customerType === 'branch'
                                ? 'bg-purple-100 text-purple-700'
                                : 'bg-blue-100 text-blue-700'
                            }`}>
                              {(customer as any).customerType === 'branch' ? 'Branch' : 'Main Client'}
                            </span>
                          </div>
                          {(customer as any).customerType === 'branch' && (customer as any).parentCustomerId && (
                            <div className="text-xs text-purple-600 mt-0.5">
                              ↳ {(customer as any).parentCustomerId?.companyName}
                            </div>
                          )}
                          <div className="text-sm text-gray-500">
                            {(customer as any).billToAddress?.city || customer.addresses?.billing?.city || (customer as any).address?.city}, {(customer as any).billToAddress?.state || customer.addresses?.billing?.state || (customer as any).address?.state}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{customer.contactDetails?.email || customer.email}</div>
                        <div className="text-sm text-gray-500">{customer.contactDetails?.phone || customer.phone}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {customer.gstNumber}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          customer.isActive 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {customer.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <button
                          onClick={() => handleToggleBYV(customer._id, !!(customer as any).settings?.byvEnabled)}
                          title={`BYV is ${(customer as any).settings?.byvEnabled ? 'ON' : 'OFF'} — click to toggle`}
                          className="flex items-center gap-1.5 text-xs font-medium"
                        >
                          {(customer as any).settings?.byvEnabled
                            ? <><ToggleRight className="h-5 w-5 text-green-600" /><span className="text-green-700">ON</span></>
                            : <><ToggleLeft className="h-5 w-5 text-gray-400" /><span className="text-gray-500">OFF</span></>}
                        </button>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {formatDate(customer.createdAt)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex justify-end gap-2">
                          <button 
                            onClick={() => navigate(`/customers/${customer._id}/users`)}
                            className="text-purple-600 hover:text-purple-900"
                            title="Manage Users"
                          >
                            <Users className="h-4 w-4" />
                          </button>
                          <button 
                            onClick={() => navigate(`/customers/${customer._id}/catalog`)}
                            className="text-blue-600 hover:text-blue-900"
                            title="Manage Catalog"
                          >
                            <Package className="h-4 w-4" />
                          </button>
                          <button 
                            onClick={() => navigate(`/customers/edit/${customer._id}`)}
                            className="text-primary-600 hover:text-primary-900"
                            title="Edit Customer"
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                          <button 
                            onClick={() => setDeleteCustomerId(customer._id)}
                            className="text-red-600 hover:text-red-900"
                            title="Delete Customer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pages > 1 && (
          <div className="px-6 py-3 border-t border-gray-200 flex items-center justify-between">
            <div className="text-sm text-gray-700">
              Showing {((page - 1) * 10) + 1} to {Math.min(page * 10, total)} of {total} results
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setPage(page - 1)}
                disabled={page === 1}
                className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <button
                onClick={() => setPage(page + 1)}
                disabled={page === pages}
                className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Single Delete Confirmation Modal */}
      {deleteCustomerId && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-xl font-bold mb-4 text-gray-900">Delete Customer</h2>
            <p className="text-gray-600 mb-6">
              Are you sure you want to delete this customer? This action cannot be undone.
            </p>
            <div className="flex gap-4">
              <button 
                onClick={() => setDeleteCustomerId(null)}
                className="btn-secondary flex-1"
              >
                Cancel
              </button>
              <button 
                onClick={() => handleDelete(deleteCustomerId)}
                className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg flex-1"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Delete Confirmation Modal */}
      {bulkDeleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-xl font-bold mb-4 text-gray-900">Delete {selectedIds.size} Customers</h2>
            <p className="text-gray-600 mb-2">
              You are about to permanently delete <strong>{selectedIds.size} customer{selectedIds.size > 1 ? 's' : ''}</strong>.
            </p>
            <p className="text-red-600 text-sm mb-6">
              This will also delete all associated users. This action cannot be undone.
            </p>
            <div className="flex gap-4">
              <button
                onClick={() => setBulkDeleteConfirm(false)}
                disabled={bulkDeleting}
                className="btn-secondary flex-1 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleBulkDelete}
                disabled={bulkDeleting}
                className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg flex-1 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {bulkDeleting ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                    Deleting...
                  </>
                ) : (
                  `Delete ${selectedIds.size} Customer${selectedIds.size > 1 ? 's' : ''}`
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
