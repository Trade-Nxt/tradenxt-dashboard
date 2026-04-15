import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, CheckCircle, XCircle, RefreshCw, FileText } from 'lucide-react'
import { toast } from 'sonner'
import { vendorRateContractsApi } from '@/services/api'

export default function VendorRateContractDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [contract, setContract] = useState<any>(null)
  const [versionHistory, setVersionHistory] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    vendorRateContractsApi.getById(id!).then(res => {
      setContract(res.data?.data || null)
      setVersionHistory(res.data?.versionHistory || [])
    }).catch(() => toast.error('Failed to load contract')).finally(() => setLoading(false))
  }, [id])

  const handleApprove = async () => {
    try {
      await vendorRateContractsApi.approve(id!)
      toast.success('Contract approved')
      window.location.reload()
    } catch (err: any) { toast.error(err.response?.data?.error || 'Failed') }
  }

  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })

  const statusBadge = (s: string) => {
    const map: Record<string, string> = {
      draft: 'bg-gray-100 text-gray-700', pending_approval: 'bg-yellow-100 text-yellow-800',
      active: 'bg-green-100 text-green-800', expired: 'bg-red-100 text-red-700',
      terminated: 'bg-red-100 text-red-800', superseded: 'bg-purple-100 text-purple-700'
    }
    return <span className={`inline-flex px-2.5 py-1 text-xs font-semibold rounded-full ${map[s] || 'bg-gray-100'}`}>{s.replace('_', ' ').toUpperCase()}</span>
  }

  if (loading) return <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" /></div>
  if (!contract) return <div className="text-center py-12 text-gray-500">Contract not found</div>

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate('/vendor-rate-contracts')} className="p-2 hover:bg-gray-100 rounded-lg">
            <ArrowLeft className="h-5 w-5 text-gray-600" />
          </button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-gray-900">{contract.contractNumber}</h1>
              {statusBadge(contract.status)}
              <span className="text-sm text-gray-500">v{contract.version}</span>
            </div>
            <p className="text-gray-600">{contract.title}</p>
          </div>
        </div>
        <div className="flex gap-2">
          {(contract.status === 'draft' || contract.status === 'pending_approval') && (
            <button onClick={handleApprove} className="btn-primary flex items-center gap-2"><CheckCircle className="h-4 w-4" /> Approve</button>
          )}
          {contract.status === 'active' && (
            <button onClick={() => navigate(`/vendor-rate-contracts/revise/${id}`)} className="btn-secondary flex items-center gap-2"><RefreshCw className="h-4 w-4" /> Revise</button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main */}
        <div className="lg:col-span-2 space-y-6">
          {/* Info */}
          <div className="card p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Contract Information</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {[
                { label: 'Vendor', value: `${contract.vendorId?.companyName} (${contract.vendorId?.vendorCode})` },
                { label: 'Valid From', value: formatDate(contract.validFrom) },
                { label: 'Valid To', value: formatDate(contract.validTo) },
                { label: 'Payment Terms', value: contract.paymentTerms },
                { label: 'Lead Time', value: `${contract.defaultLeadTimeDays} days` },
                { label: 'Created', value: formatDate(contract.createdAt) },
              ].map((f, i) => (
                <div key={i}>
                  <p className="text-xs text-gray-500">{f.label}</p>
                  <p className="text-sm font-medium text-gray-900">{f.value}</p>
                </div>
              ))}
            </div>
            {contract.description && <p className="mt-4 text-sm text-gray-600">{contract.description}</p>}
            {contract.revisionNotes && (
              <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                <p className="text-xs text-blue-600 font-medium">Revision Notes</p>
                <p className="text-sm text-blue-800">{contract.revisionNotes}</p>
              </div>
            )}
          </div>

          {/* Items */}
          <div className="card p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Contract Items ({contract.items.length})</h2>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    {['Product', 'SKU', 'Locked Price', 'Unit', 'GST', 'MOQ', 'City Prices'].map(h => (
                      <th key={h} className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {contract.items.map((item: any, i: number) => (
                    <tr key={i} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm font-medium text-gray-900">{item.productId?.name || 'N/A'}</td>
                      <td className="px-4 py-3 text-sm text-gray-600">{item.productId?.sku || '-'}</td>
                      <td className="px-4 py-3 text-sm font-medium text-gray-900">₹{item.lockedPrice?.toLocaleString()}</td>
                      <td className="px-4 py-3 text-sm text-gray-700">{item.unit}</td>
                      <td className="px-4 py-3 text-sm text-gray-700">{item.gstRate}%</td>
                      <td className="px-4 py-3 text-sm text-gray-700">{item.moq}</td>
                      <td className="px-4 py-3 text-sm">
                        {item.cityPricing?.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {item.cityPricing.map((cp: any, ci: number) => (
                              <span key={ci} className="inline-flex px-1.5 py-0.5 text-xs bg-blue-50 text-blue-700 rounded">{cp.city}: ₹{cp.price}</span>
                            ))}
                          </div>
                        ) : <span className="text-gray-400">—</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Audit */}
          <div className="card p-6">
            <h3 className="text-sm font-semibold text-gray-900 mb-3">Audit Trail</h3>
            <div className="space-y-3 text-sm">
              <div>
                <p className="text-xs text-gray-500">Created By</p>
                <p className="text-gray-900">{contract.createdBy?.firstName} {contract.createdBy?.lastName}</p>
              </div>
              {contract.approvedBy && (
                <div>
                  <p className="text-xs text-gray-500">Approved By</p>
                  <p className="text-gray-900">{contract.approvedBy?.firstName} {contract.approvedBy?.lastName}</p>
                  <p className="text-xs text-gray-400">{formatDate(contract.approvedAt)}</p>
                </div>
              )}
              {contract.terminatedBy && (
                <div>
                  <p className="text-xs text-gray-500">Terminated</p>
                  <p className="text-red-600 text-xs">{contract.terminationReason}</p>
                  <p className="text-xs text-gray-400">{formatDate(contract.terminatedAt)}</p>
                </div>
              )}
            </div>
          </div>

          {/* Version History */}
          {versionHistory.length > 0 && (
            <div className="card p-6">
              <h3 className="text-sm font-semibold text-gray-900 mb-3">Version History</h3>
              <div className="space-y-2">
                {versionHistory.map((v: any) => (
                  <div key={v._id} className={`flex items-center justify-between p-2 rounded text-sm ${v._id === id ? 'bg-primary-50 border border-primary-200' : 'hover:bg-gray-50'}`}>
                    <div>
                      <span className="font-medium text-gray-900">v{v.version}</span>
                      <span className="text-xs text-gray-500 ml-2">{v.contractNumber}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs px-1.5 py-0.5 rounded-full ${v.status === 'active' ? 'bg-green-100 text-green-700' : v.status === 'superseded' ? 'bg-purple-100 text-purple-700' : 'bg-gray-100 text-gray-600'}`}>
                        {v.status}
                      </span>
                      {v._id !== id && (
                        <button onClick={() => navigate(`/vendor-rate-contracts/${v._id}`)} className="text-primary-600 hover:text-primary-800">
                          <FileText className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {contract.notes && (
            <div className="card p-6">
              <h3 className="text-sm font-semibold text-gray-900 mb-2">Notes</h3>
              <p className="text-sm text-gray-600">{contract.notes}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
