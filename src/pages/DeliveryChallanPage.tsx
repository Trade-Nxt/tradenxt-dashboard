import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Printer, FileText } from 'lucide-react'
import { challansApi } from '@/services/api'
import { DeliveryChallan } from '@/types/deliveryChallan'

export default function DeliveryChallanPage() {
  const { id, orderId } = useParams<{ id?: string; orderId?: string }>()
  const navigate = useNavigate()
  const [challan, setChallan] = useState<DeliveryChallan | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetch = async () => {
      try {
        if (orderId) {
          const res = await challansApi.getByOrder(orderId)
          setChallan(res.data.data)
        } else if (id) {
          const res = await challansApi.getById(id)
          setChallan(res.data.data)
        }
      } catch {
        setError('Delivery challan not found.')
      } finally {
        setLoading(false)
      }
    }
    fetch()
  }, [id, orderId])

  if (loading) return (
    <div className="flex items-center justify-center py-32">
      <div className="w-10 h-10 border-[3px] border-primary-600 border-t-transparent rounded-full animate-spin" />
    </div>
  )

  if (error || !challan) return (
    <div className="text-center py-20">
      <FileText className="w-10 h-10 text-gray-300 mx-auto mb-3" />
      <p className="text-gray-500 font-medium mb-3">{error || 'Challan not found'}</p>
      <button onClick={() => navigate(-1)} className="btn-secondary">Go Back</button>
    </div>
  )

  const v = challan.vendorDetails
  const d = challan.deliverTo
  const challanDate = new Date(challan.challanDate).toLocaleDateString('en-IN', {
    day: '2-digit', month: '2-digit', year: 'numeric'
  })

  return (
    <div className="space-y-4">
      {/* Action bar */}
      <div className="flex items-center justify-between print:hidden">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 font-medium">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <button onClick={() => window.print()}
          className="btn-primary flex items-center gap-2 text-sm">
          <Printer className="w-4 h-4" /> Print / Download PDF
        </button>
      </div>

      {/* Challan document */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden print:shadow-none print:border-0"
        style={{ fontFamily: 'Arial, sans-serif', fontSize: '13px' }}>

        {/* Header */}
        <div className="flex items-start justify-between px-8 pt-8 pb-5 border-b-2 border-gray-800">
          <div>
            <p className="text-lg font-bold text-gray-900">ProcurAI Technologies</p>
            <p className="text-xs text-gray-500">Enterprise Procurement Platform</p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold text-gray-800 tracking-wide">Delivery Challan</p>
            <p className="text-xs text-gray-500 mt-0.5">Delivery Challan #</p>
            <p className="text-xl font-extrabold text-gray-900">{challan.challanNumber}</p>
          </div>
        </div>

        {/* Vendor block */}
        <div className="px-8 py-5 border-b border-gray-200 bg-gray-50 print:bg-white">
          <p className="font-bold text-gray-900">{v.companyName}</p>
          <p className="text-gray-600 text-xs mt-0.5">{v.addressLine1},</p>
          <p className="text-gray-600 text-xs">{v.addressLine2}.</p>
          <p className="text-gray-600 text-xs">{v.city} {v.state} {v.pincode}, {v.country}</p>
          <p className="text-gray-600 text-xs mt-1">GSTIN: <span className="font-semibold text-gray-800">{v.gstin}</span></p>
          <p className="text-gray-600 text-xs">{v.phone} · {v.email} · {v.website}</p>
        </div>

        {/* Deliver To + Meta */}
        <div className="grid grid-cols-2 border-b border-gray-200">
          <div className="px-8 py-5 border-r border-gray-200">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Deliver To</p>
            <p className="font-bold text-gray-900">{d.gstTradeName || d.branchName}</p>
            {d.gstTradeName && d.gstTradeName !== d.branchName && <p className="text-xs text-gray-500">{d.branchName}</p>}
            {d.addressLine1 ? (
              <>
                <p className="text-xs text-gray-700 mt-1">{d.addressLine1}</p>
                {d.addressLine2 && <p className="text-xs text-gray-700">{d.addressLine2}</p>}
                <p className="text-xs text-gray-700">{[d.city, d.pincode].filter(Boolean).join(' - ')}{d.state ? `, ${d.state}` : ''}{d.country ? `, ${d.country}` : ''}</p>
              </>
            ) : (
              <p className="text-xs text-gray-400 italic mt-1">Address not available</p>
            )}
            {d.gstin && <p className="text-xs text-gray-600 mt-1">GSTIN: <span className="font-semibold">{d.gstin}</span></p>}
            {challan.placeOfSupply && (
              <p className="text-xs text-gray-600 mt-2"><span className="font-semibold">Place Of Supply:</span> {challan.placeOfSupply}</p>
            )}
          </div>
          <div className="px-8 py-5">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3">Challan Details</p>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-gray-500">Challan Date</span><span className="font-semibold">{challanDate}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Challan Type</span><span className="font-semibold">{challan.challanType}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Order Ref</span>
                <span className="font-semibold">{typeof challan.orderId === 'object' ? challan.orderId?.orderNumber : '—'}</span>
              </div>
              {challan.status === 'cancelled' && (
                <div className="mt-2 bg-red-50 border border-red-200 rounded px-3 py-1.5">
                  <p className="text-xs font-bold text-red-600 uppercase">CANCELLED</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Items table */}
        <div className="px-8 py-5">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-gray-800 text-white">
                <th className="px-3 py-2.5 text-left text-xs font-semibold w-10">#</th>
                <th className="px-3 py-2.5 text-left text-xs font-semibold">Item &amp; Description</th>
                <th className="px-3 py-2.5 text-left text-xs font-semibold w-28">HSN/SAC</th>
                <th className="px-3 py-2.5 text-right text-xs font-semibold w-24">Qty</th>
              </tr>
            </thead>
            <tbody>
              {challan.items.map((item, i) => (
                <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                  <td className="px-3 py-3 text-gray-600 align-top">{item.srNo}</td>
                  <td className="px-3 py-3 align-top">
                    <p className="font-semibold text-gray-900">{item.itemName}</p>
                    {item.description && <p className="text-xs text-gray-500 mt-0.5">{item.description}</p>}
                  </td>
                  <td className="px-3 py-3 text-gray-700 align-top font-mono text-xs">{item.hsnCode || '—'}</td>
                  <td className="px-3 py-3 text-right font-semibold text-gray-900 align-top">{item.quantity} {item.unit}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="px-8 pb-8">
          <div className="border-t-2 border-gray-800 pt-3 mb-8">
            <p className="text-sm font-semibold text-gray-700">
              Items in Total: <span className="text-gray-900 font-bold">{challan.totalItemsCount}</span>
            </p>
          </div>
          <div className="flex justify-between items-end">
            {/* QR Code */}
            {challan.qrCode && (
              <div className="text-center">
                <img src={challan.qrCode} alt="QR Code" className="w-28 h-28 border border-gray-200 rounded" />
                <p className="text-[9px] text-gray-400 mt-1">Scan to verify</p>
              </div>
            )}
            <div className="text-center w-52">
              <div className="border border-gray-300 rounded h-16 mb-2 flex items-center justify-center">
                <p className="text-xs text-gray-300 italic">Signature</p>
              </div>
              <p className="font-semibold text-gray-900 text-sm">{challan.authorizedSignatory}</p>
              <p className="text-xs text-gray-500 mt-0.5">Authorized Signature</p>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @media print {
          @page { size: A4; margin: 15mm; }
          body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
      `}</style>
    </div>
  )
}
