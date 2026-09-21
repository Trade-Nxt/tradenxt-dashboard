import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { ArrowLeft, Building2, Mail, MapPin, Tag, FileText, CheckCircle, XCircle, Clock, ExternalLink } from 'lucide-react'
import { format } from 'date-fns'
import { toast } from 'sonner'
import { vendorOnboardingApi } from '@/services/api'
import Modal from '@/components/ui/Modal'

const STATUS_BADGE: Record<string, string> = {
  pending:      'bg-yellow-100 text-yellow-800',
  under_review: 'bg-blue-100 text-blue-800',
  approved:     'bg-green-100 text-green-800',
  rejected:     'bg-red-100 text-red-800',
}
const STATUS_LABEL: Record<string, string> = {
  pending: 'Pending', under_review: 'Under Review', approved: 'Approved', rejected: 'Rejected',
}

function InfoRow({ label, value }: { label: string; value?: string | number | null }) {
  return (
    <div className="flex flex-col sm:flex-row sm:gap-4 py-2 border-b border-gray-100 last:border-0">
      <span className="text-xs font-medium text-gray-500 uppercase tracking-wide sm:w-40 flex-shrink-0">{label}</span>
      <span className="text-sm text-gray-900 mt-0.5 sm:mt-0">{value || <span className="text-gray-400 italic">—</span>}</span>
    </div>
  )
}

export default function VendorRequestDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [request, setRequest] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)

  // Modals
  const [showApproveModal, setShowApproveModal] = useState(false)
  const [showRejectModal, setShowRejectModal] = useState(false)
  const [rejectionReason, setRejectionReason] = useState('')
  const [rejectError, setRejectError] = useState('')

  // Notes
  const [notes, setNotes] = useState('')
  const notesSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const fetchRequest = async () => {
    try {
      setLoading(true)
      const res = await vendorOnboardingApi.getById(id!)
      setRequest(res.data.data)
      setNotes(res.data.data.notes || '')
    } catch {
      toast.error('Failed to load request')
      navigate('/vendor-requests')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchRequest() }, [id])

  const handleNotesBlur = () => {
    if (notesSaveTimer.current) clearTimeout(notesSaveTimer.current)
    notesSaveTimer.current = setTimeout(async () => {
      try {
        await vendorOnboardingApi.updateNotes(id!, notes)
      } catch { /* silent */ }
    }, 300)
  }

  const handleMarkUnderReview = async () => {
    try {
      setActionLoading(true)
      await vendorOnboardingApi.updateStatus(id!, { status: 'under_review' })
      toast.success('Marked as under review')
      fetchRequest()
    } catch (e: any) {
      toast.error(e.response?.data?.error || 'Failed to update status')
    } finally {
      setActionLoading(false)
    }
  }

  const handleApprove = async () => {
    try {
      setActionLoading(true)
      const res = await vendorOnboardingApi.updateStatus(id!, { status: 'approved', notes })
      toast.success(`Vendor approved! Code: ${res.data.vendor?.vendorCode}`)
      setShowApproveModal(false)
      fetchRequest()
    } catch (e: any) {
      toast.error(e.response?.data?.error || 'Approval failed')
    } finally {
      setActionLoading(false)
    }
  }

  const handleReject = async () => {
    if (!rejectionReason.trim()) { setRejectError('Rejection reason is required'); return }
    try {
      setActionLoading(true)
      await vendorOnboardingApi.updateStatus(id!, { status: 'rejected', rejectionReason, notes })
      toast.success('Request rejected and vendor notified')
      setShowRejectModal(false)
      setRejectionReason('')
      fetchRequest()
    } catch (e: any) {
      toast.error(e.response?.data?.error || 'Rejection failed')
    } finally {
      setActionLoading(false)
    }
  }

  if (loading) return (
    <div className="flex justify-center py-20">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
    </div>
  )

  if (!request) return null

  const isActionable = ['pending', 'under_review'].includes(request.status)

  return (
    <div className="space-y-6">
      {/* Back */}
      <button onClick={() => navigate('/vendor-requests')}
        className="flex items-center gap-2 text-gray-600 hover:text-gray-900 text-sm">
        <ArrowLeft className="h-4 w-4" /> Back to Requests
      </button>

      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{request.companyInfo?.companyName}</h1>
          <p className="text-gray-500 text-sm mt-1 font-mono">{request.requestCode}</p>
        </div>
        <span className={`inline-flex px-3 py-1.5 text-sm font-semibold rounded-full ${STATUS_BADGE[request.status]}`}>
          {STATUS_LABEL[request.status]}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* LEFT — Details */}
        <div className="lg:col-span-2 space-y-5">

          {/* Company Info */}
          <div className="card p-6">
            <h2 className="text-base font-semibold text-gray-900 flex items-center gap-2 mb-4">
              <Building2 className="h-4 w-4 text-gray-500" /> Company Information
            </h2>
            <InfoRow label="Company Name" value={request.companyInfo?.companyName} />
            <InfoRow label="Business Type" value={request.companyInfo?.businessType?.replace('_', ' ')} />
            <InfoRow label="GST Number" value={request.companyInfo?.gstNumber} />
            <InfoRow label="PAN Number" value={request.companyInfo?.panNumber} />
            <InfoRow label="MSME Number" value={request.companyInfo?.msmeNumber} />
            <InfoRow label="Year Established" value={request.companyInfo?.yearEstablished} />
            <InfoRow label="Website" value={request.companyInfo?.website} />
            <div className="flex flex-col sm:flex-row sm:gap-4 py-2 border-b border-gray-100 last:border-0">
              <span className="text-xs font-medium text-gray-500 uppercase tracking-wide sm:w-40 flex-shrink-0">Client (BYV)</span>
              <span className="text-sm text-gray-900 mt-0.5 sm:mt-0">
                {request.ownerClientId
                  ? <span className="inline-flex px-2 py-0.5 text-xs font-semibold rounded-full bg-purple-100 text-purple-800">{request.ownerClientId.companyName}</span>
                  : <span className="text-gray-400 italic">TradeNXT ™ (no client)</span>}
              </span>
            </div>
          </div>

          {/* Contact */}
          <div className="card p-6">
            <h2 className="text-base font-semibold text-gray-900 flex items-center gap-2 mb-4">
              <Mail className="h-4 w-4 text-gray-500" /> Contact Details
            </h2>
            <InfoRow label="Name" value={request.contactDetails?.primaryContact} />
            <InfoRow label="Designation" value={request.contactDetails?.designation} />
            <InfoRow label="Email" value={request.contactDetails?.email} />
            <InfoRow label="Phone" value={request.contactDetails?.phone} />
            <InfoRow label="Alternate Phone" value={request.contactDetails?.alternatePhone} />
          </div>

          {/* Address */}
          <div className="card p-6">
            <h2 className="text-base font-semibold text-gray-900 flex items-center gap-2 mb-4">
              <MapPin className="h-4 w-4 text-gray-500" /> Warehouse / Pickup Address
            </h2>
            <InfoRow label="Street" value={request.warehouseAddress?.street} />
            <InfoRow label="City" value={request.warehouseAddress?.city} />
            <InfoRow label="State" value={request.warehouseAddress?.state} />
            <InfoRow label="Pincode" value={request.warehouseAddress?.pincode} />
            <InfoRow label="Country" value={request.warehouseAddress?.country} />
            <InfoRow label="Notes" value={request.warehouseAddress?.additionalNotes} />
          </div>

          {/* Categories */}
          <div className="card p-6">
            <h2 className="text-base font-semibold text-gray-900 flex items-center gap-2 mb-4">
              <Tag className="h-4 w-4 text-gray-500" /> Categories Requested
            </h2>
            {request.categories?.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-2 pr-4 text-xs font-medium text-gray-500 uppercase">Category</th>
                      <th className="text-left py-2 pr-4 text-xs font-medium text-gray-500 uppercase">Monthly Capacity</th>
                      <th className="text-left py-2 text-xs font-medium text-gray-500 uppercase">Lead Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {request.categories.map((cat: any, i: number) => (
                      <tr key={i}>
                        <td className="py-2 pr-4 font-medium text-gray-900">{cat.categoryName || cat.categoryId?.name || '—'}</td>
                        <td className="py-2 pr-4 text-gray-600">
                          {cat.monthlyCapacity?.value ? `${cat.monthlyCapacity.value} ${cat.monthlyCapacity.unit}` : '—'}
                        </td>
                        <td className="py-2 text-gray-600">{cat.leadTimeDays} days</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
            {request.customCategories && (
              <div className={request.categories?.length > 0 ? 'mt-4 pt-4 border-t border-gray-100' : ''}>
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Custom / Unlisted Categories</p>
                <p className="text-sm text-gray-800 whitespace-pre-wrap">{request.customCategories}</p>
              </div>
            )}
            {!request.categories?.length && !request.customCategories && (
              <p className="text-gray-400 text-sm">No categories specified</p>
            )}
          </div>

          {/* Additional Info */}
          {(request.additionalInfo?.shortBio || request.additionalInfo?.averageOrderValue || request.additionalInfo?.references) && (
            <div className="card p-6">
              <h2 className="text-base font-semibold text-gray-900 flex items-center gap-2 mb-4">
                <FileText className="h-4 w-4 text-gray-500" /> Additional Information
              </h2>
              <InfoRow label="About" value={request.additionalInfo?.shortBio} />
              <InfoRow label="Avg Order Value" value={request.additionalInfo?.averageOrderValue ? `₹${request.additionalInfo.averageOrderValue.toLocaleString()}` : null} />
              <InfoRow label="References" value={request.additionalInfo?.references} />
            </div>
          )}
        </div>

        {/* RIGHT — Review Panel */}
        <div className="space-y-5">

          {/* Metadata */}
          <div className="card p-5">
            <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-3">Request Info</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Code</span>
                <span className="font-mono font-medium text-gray-900">{request.requestCode}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Client</span>
                {request.ownerClientId
                  ? <span className="inline-flex px-2 py-0.5 text-xs font-semibold rounded-full bg-purple-100 text-purple-800">{request.ownerClientId.companyName}</span>
                  : <span className="text-gray-400 text-xs italic">TradeNXT ™</span>}
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Submitted</span>
                <span className="text-gray-900">{format(new Date(request.submittedAt), 'MMM dd, yyyy')}</span>
              </div>
              {request.reviewedAt && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Reviewed</span>
                  <span className="text-gray-900">{format(new Date(request.reviewedAt), 'MMM dd, yyyy')}</span>
                </div>
              )}
              {request.reviewedBy && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Reviewed by</span>
                  <span className="text-gray-900">{request.reviewedBy.firstName} {request.reviewedBy.lastName}</span>
                </div>
              )}
            </div>
          </div>

          {/* Actions */}
          {isActionable && (
            <div className="card p-5 space-y-3">
              <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Actions</h2>

              {request.status === 'pending' && (
                <button onClick={handleMarkUnderReview} disabled={actionLoading}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2 border border-blue-300 text-blue-700 bg-blue-50 rounded-lg hover:bg-blue-100 text-sm font-medium transition-colors disabled:opacity-50">
                  <Clock className="h-4 w-4" /> Mark as Under Review
                </button>
              )}

              <button onClick={() => setShowApproveModal(true)} disabled={actionLoading}
                className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm font-semibold transition-colors disabled:opacity-50">
                <CheckCircle className="h-4 w-4" /> Approve Vendor
              </button>

              <button onClick={() => { setShowRejectModal(true); setRejectError('') }} disabled={actionLoading}
                className="w-full flex items-center justify-center gap-2 px-4 py-2 border border-red-300 text-red-700 bg-red-50 rounded-lg hover:bg-red-100 text-sm font-medium transition-colors disabled:opacity-50">
                <XCircle className="h-4 w-4" /> Reject Request
              </button>
            </div>
          )}

          {/* Approved state */}
          {request.status === 'approved' && request.vendorId && (
            <div className="card p-5 bg-green-50 border border-green-200">
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle className="h-5 w-5 text-green-600" />
                <h2 className="text-sm font-semibold text-green-800">Vendor Created</h2>
              </div>
              <p className="text-sm text-green-700 mb-3">
                Code: <span className="font-mono font-bold">{request.vendorId.vendorCode}</span>
              </p>
              <Link to={`/vendors`}
                className="inline-flex items-center gap-1 text-sm text-green-700 hover:text-green-900 font-medium underline">
                View Vendor Profile <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}

          {/* Rejected state */}
          {request.status === 'rejected' && (
            <div className="card p-5 bg-red-50 border border-red-200">
              <div className="flex items-center gap-2 mb-2">
                <XCircle className="h-5 w-5 text-red-600" />
                <h2 className="text-sm font-semibold text-red-800">Request Rejected</h2>
              </div>
              <p className="text-sm text-red-700"><strong>Reason:</strong> {request.rejectionReason}</p>
              {request.reviewedAt && (
                <p className="text-xs text-red-500 mt-1">{format(new Date(request.reviewedAt), 'MMM dd, yyyy')}</p>
              )}
            </div>
          )}

          {/* Internal Notes */}
          <div className="card p-5">
            <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-2">Internal Notes</h2>
            <p className="text-xs text-gray-400 mb-2">Not visible to vendor. Auto-saved on blur.</p>
            <textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              onBlur={handleNotesBlur}
              rows={4}
              placeholder="Add internal notes..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
            />
          </div>
        </div>
      </div>

      {/* Approve Modal */}
      <Modal isOpen={showApproveModal} onClose={() => setShowApproveModal(false)} title="Approve Vendor" size="sm">
        <div className="space-y-4">
          <p className="text-gray-600 text-sm">
            Approving this request will create a vendor account and send login credentials to{' '}
            <strong>{request.contactDetails?.email}</strong>. Proceed?
          </p>
          <div className="flex justify-end gap-3">
            <button onClick={() => setShowApproveModal(false)} className="btn-secondary" disabled={actionLoading}>Cancel</button>
            <button onClick={handleApprove} disabled={actionLoading}
              className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg font-medium text-sm transition-colors disabled:opacity-50">
              {actionLoading ? 'Approving...' : 'Yes, Approve'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Reject Modal */}
      <Modal isOpen={showRejectModal} onClose={() => setShowRejectModal(false)} title="Reject Request" size="sm">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Reason for rejection <span className="text-red-500">*</span>
            </label>
            <textarea
              value={rejectionReason}
              onChange={e => { setRejectionReason(e.target.value); setRejectError('') }}
              rows={3}
              placeholder="Explain why this request is being rejected..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-red-400 focus:border-transparent resize-none"
            />
            {rejectError && <p className="text-red-500 text-xs mt-1">{rejectError}</p>}
          </div>
          <div className="flex justify-end gap-3">
            <button onClick={() => setShowRejectModal(false)} className="btn-secondary" disabled={actionLoading}>Cancel</button>
            <button onClick={handleReject} disabled={actionLoading}
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-medium text-sm transition-colors disabled:opacity-50">
              {actionLoading ? 'Rejecting...' : 'Reject Request'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
