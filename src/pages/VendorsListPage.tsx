import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Search, Edit, Trash2, KeyRound, GitMerge } from 'lucide-react'
import { toast } from 'sonner'
import { vendorsApi, api } from '@/services/api'
import { formatDate } from '@/lib/utils'
import { useAuthStore } from '@/stores/authStore'

export default function VendorsListPage() {
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const isCentralAdmin = user?.role === 'central_admin'
  const [vendors, setVendors] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [ownerFilter, setOwnerFilter] = useState<'all' | 'tradenxt' | 'client'>('all')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [pages, setPages] = useState(0)

  const [vendorCredStatus, setVendorCredStatus] = useState<Record<string, boolean>>({})
  const [vendorInvoiceStatus, setVendorInvoiceStatus] = useState<Record<string, boolean>>({})

  const fetchVendors = async () => {
    try {
      setLoading(true)
      const response = await vendorsApi.getAll({ page, limit: 10, search: search || undefined, ownerType: ownerFilter === 'all' ? undefined : ownerFilter })
      const data = response.data
      const list = data.data || []
      setVendors(list)
      setTotal(data.pagination?.total || 0)
      setPages(data.pagination?.pages || 0)
      // Fetch credential status for all vendors in parallel
      const credResults = await Promise.allSettled(list.map((v: any) => vendorsApi.getCredentials(v._id)))
      const statusMap: Record<string, boolean> = {}
      credResults.forEach((r, i) => {
        if (r.status === 'fulfilled') statusMap[list[i]._id] = r.value.data.data?.passwordPending ?? true
        else statusMap[list[i]._id] = true
      })
      setVendorCredStatus(statusMap)
      // Fetch invoice setting status in batch
      try {
        const invoiceRes = await api.post('/invoice-settings/check-batch', { vendorIds: list.map((v: any) => v._id) })
        setVendorInvoiceStatus(invoiceRes.data.data || {})
      } catch { setVendorInvoiceStatus({}) }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to fetch vendors')
    } finally {
      setLoading(false)
    }
  }

  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)
  useEffect(() => { fetchVendors() }, [page, search, ownerFilter])

  const handleDelete = async () => {
    if (!deleteId) return
    try {
      setDeleting(true)
      await vendorsApi.delete(deleteId)
      toast.success('Vendor deleted successfully')
      setDeleteId(null)
      fetchVendors()
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to delete vendor')
    } finally {
      setDeleting(false)
    }
  }

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    setPage(1)
    fetchVendors()
  }

  const getStatusBadge = (status: string, isActive: boolean) => {
    if (!isActive) return 'bg-red-100 text-red-800'
    const map: Record<string, string> = {
      active: 'bg-green-100 text-green-800',
      approved: 'bg-blue-100 text-blue-800',
      created: 'bg-yellow-100 text-yellow-800',
      pending_verification: 'bg-orange-100 text-orange-800',
      blocked: 'bg-red-100 text-red-800',
      rejected: 'bg-red-100 text-red-800',
    }
    return map[status] || 'bg-gray-100 text-gray-800'
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Vendors</h1>
          <p className="text-gray-600">Manage vendor accounts and onboarding</p>
        </div>
        <button onClick={() => navigate('/vendors/create')} className="btn-primary flex items-center gap-2">
          <Plus className="h-4 w-4" />
          Onboard Vendor
        </button>
      </div>

      {/* Search + Filter */}
      <div className="card p-4">
        <form onSubmit={handleSearch} className="flex gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search vendors..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              />
            </div>
          </div>
          <select
            value={ownerFilter}
            onChange={e => { setOwnerFilter(e.target.value as any); setPage(1); }}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500"
          >
            <option value="all">All Vendors</option>
            <option value="tradenxt">TradeNXT ™-Managed</option>
            <option value="client">Client-Owned (BYV)</option>
          </select>
          <button type="submit" className="btn-primary">Search</button>
        </form>
      </div>

      {/* Table */}
      <div className="card">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Vendor</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Username</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Client</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Primary Contact</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Created</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-4 text-center">
                    <div className="flex justify-center">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-600"></div>
                    </div>
                  </td>
                </tr>
              ) : vendors.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-4 text-center text-gray-500">No vendors found</td>
                </tr>
              ) : (
                vendors.map(vendor => (
                  <tr key={vendor._id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shrink-0 overflow-hidden">
                          {vendor.profileImage ? (
                            <img src={vendor.profileImage} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-[10px] font-bold text-white">{vendor.companyName?.charAt(0)}</span>
                          )}
                        </div>
                        <div>
                          <div className="text-sm font-medium text-gray-900">{vendor.companyName}</div>
                          <div className="text-sm text-gray-500">{vendor.address?.city}, {vendor.address?.state}</div>
                          {vendorInvoiceStatus[vendor._id] === false && (
                            <span className="inline-flex items-center mt-1 px-2 py-0.5 text-xs font-medium rounded-full bg-red-100 text-red-700">
                              Invoice settings are not configured
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-gray-900">{vendor.username || vendor.vendorCode}</span>
                        {vendor.ownerType === 'client' && (
                          <span className="inline-flex px-2 py-0.5 text-xs font-semibold rounded-full bg-purple-100 text-purple-800">
                            Client-Owned
                          </span>
                        )}
                      </div>
                      {vendorCredStatus[vendor._id] && (
                        <span className="inline-flex items-center mt-1 px-2 py-0.5 text-xs font-medium rounded-full bg-amber-100 text-amber-800">
                          Credential creation pending
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {vendor.ownerClientId?.companyName || '—'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{vendor.contactPerson?.name}</div>
                      <div className="text-sm text-gray-500">{vendor.contactPerson?.email}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusBadge(vendor.status, vendor.isActive)}`}>
                        {vendor.isActive ? vendor.status : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatDate(vendor.createdAt)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex justify-end gap-2">
                        {(vendor.ownerType !== 'client' || isCentralAdmin) && (
                          <>
                            <button
                              onClick={() => navigate(`/vendors/edit/${vendor._id}`)}
                              className="text-primary-600 hover:text-primary-900"
                              title="Edit Vendor"
                            >
                              <Edit className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => navigate(`/vendors/${vendor._id}/credentials`)}
                              className="text-amber-600 hover:text-amber-900"
                              title="Vendor Configurations"
                            >
                              <KeyRound className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => navigate(`/vendors/${vendor._id}/mapping`)}
                              className="text-indigo-600 hover:text-indigo-900"
                              title="Vendor Mapping"
                            >
                              <GitMerge className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => setDeleteId(vendor._id)}
                              className="text-red-600 hover:text-red-900"
                              title="Delete Vendor"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </>
                        )}
                        {vendor.ownerType === 'client' && !isCentralAdmin && (
                          <span className="text-xs text-gray-400 italic">Read-only</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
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
              <button onClick={() => setPage(page - 1)} disabled={page === 1} className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed">Previous</button>
              <button onClick={() => setPage(page + 1)} disabled={page === pages} className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed">Next</button>
            </div>
          </div>
        )}
      </div>
      {/* Delete Confirmation Modal */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-lg p-6 max-w-sm w-full mx-4 shadow-xl">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Delete Vendor</h3>
            <p className="text-sm text-gray-600 mb-4">
              Are you sure you want to delete this vendor? This will also remove their portal access. This action cannot be undone.
            </p>
            <div className="flex justify-end gap-3">
              <button onClick={() => setDeleteId(null)} className="btn-secondary" disabled={deleting}>Cancel</button>
              <button onClick={handleDelete} className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 disabled:opacity-50" disabled={deleting}>
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
