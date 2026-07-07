import { useState, useEffect } from 'react'
import { Trophy, TrendingUp, Clock, Star, Shield, ArrowUpDown, Search } from 'lucide-react'
import { api } from '@/services/api'

interface VendorScore {
  _id: string
  vendorCode: string
  companyName: string
  status: string
  city: string
  state: string
  client: string
  leadTimeDays: number
  totalOrders: number
  completedOrders: number
  cancelledOrders: number
  onTimeRate: number
  averageRating: number
  slaComplianceRate: number
  scores: { leadTime: number; onTimeDelivery: number; rating: number; sla: number; total: number }
}

type SortKey = 'total' | 'leadTime' | 'onTimeDelivery' | 'rating' | 'sla' | 'totalOrders'

export default function VendorPriorityPage() {
  const [vendors, setVendors] = useState<VendorScore[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [sortBy, setSortBy] = useState<SortKey>('total')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')

  useEffect(() => {
    api.get('/vendors/scoreboard')
      .then(res => setVendors(res.data?.data || []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const handleSort = (key: SortKey) => {
    if (sortBy === key) setSortDir(d => d === 'desc' ? 'asc' : 'desc')
    else { setSortBy(key); setSortDir('desc') }
  }

  const filtered = vendors.filter(v =>
    v.companyName.toLowerCase().includes(search.toLowerCase()) ||
    v.vendorCode.toLowerCase().includes(search.toLowerCase()) ||
    v.city.toLowerCase().includes(search.toLowerCase())
  )

  const sorted = [...filtered].sort((a, b) => {
    let av: number, bv: number
    if (sortBy === 'totalOrders') { av = a.totalOrders; bv = b.totalOrders }
    else { av = a.scores[sortBy]; bv = b.scores[sortBy] }
    return sortDir === 'desc' ? bv - av : av - bv
  })

  const getScoreColor = (score: number) => {
    if (score >= 70) return 'text-green-700 bg-green-50'
    if (score >= 40) return 'text-amber-700 bg-amber-50'
    return 'text-red-700 bg-red-50'
  }

  const getScoreBadge = (score: number) => {
    if (score >= 80) return { label: 'Excellent', color: 'bg-green-100 text-green-800' }
    if (score >= 60) return { label: 'Good', color: 'bg-blue-100 text-blue-800' }
    if (score >= 40) return { label: 'Average', color: 'bg-amber-100 text-amber-800' }
    return { label: 'Needs Improvement', color: 'bg-red-100 text-red-800' }
  }

  const SortHeader = ({ label, sortKey, icon: Icon }: { label: string; sortKey: SortKey; icon?: any }) => (
    <th className="px-3 py-3 text-left cursor-pointer hover:bg-gray-50 select-none" onClick={() => handleSort(sortKey)}>
      <div className="flex items-center gap-1 text-xs font-semibold text-gray-500 uppercase tracking-wide">
        {Icon && <Icon className="h-3 w-3" />}
        {label}
        {sortBy === sortKey && <ArrowUpDown className="h-3 w-3 text-primary-600" />}
      </div>
    </th>
  )

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Vendor Priority</h1>
        <p className="text-gray-600">All vendors ranked by overall performance score</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="card p-4">
          <p className="text-xs text-gray-500">Total Vendors</p>
          <p className="text-2xl font-bold text-gray-900">{vendors.length}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-gray-500">Avg Score</p>
          <p className="text-2xl font-bold text-gray-900">
            {vendors.length > 0 ? (vendors.reduce((s, v) => s + v.scores.total, 0) / vendors.length).toFixed(1) : '0'}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-gray-500">Top Performer</p>
          <p className="text-sm font-bold text-green-700 truncate">{vendors[0]?.companyName || '—'}</p>
          <p className="text-xs text-gray-400">{vendors[0]?.scores.total || 0} pts</p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-gray-500">Needs Attention</p>
          <p className="text-2xl font-bold text-red-600">{vendors.filter(v => v.scores.total < 40).length}</p>
        </div>
      </div>

      {/* Search */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search vendor name, code, or city..."
            className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
          />
        </div>
        <p className="text-sm text-gray-500">{sorted.length} vendor{sorted.length !== 1 ? 's' : ''}</p>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-3 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide w-10">#</th>
                <th className="px-3 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Vendor</th>
                <SortHeader label="Score" sortKey="total" icon={Trophy} />
                <SortHeader label="Lead Time" sortKey="leadTime" icon={Clock} />
                <SortHeader label="On-Time" sortKey="onTimeDelivery" icon={TrendingUp} />
                <SortHeader label="Rating" sortKey="rating" icon={Star} />
                <SortHeader label="SLA" sortKey="sla" icon={Shield} />
                <SortHeader label="Orders" sortKey="totalOrders" />
                <th className="px-3 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {sorted.map((v, idx) => {
                const badge = getScoreBadge(v.scores.total)
                return (
                  <tr key={v._id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-3 py-3">
                      <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold ${
                        idx === 0 ? 'bg-yellow-100 text-yellow-800' :
                        idx === 1 ? 'bg-gray-100 text-gray-700' :
                        idx === 2 ? 'bg-orange-100 text-orange-700' :
                        'text-gray-400'
                      }`}>
                        {idx + 1}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shrink-0 overflow-hidden">
                          {(v as any).profileImage ? (
                            <img src={(v as any).profileImage} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-[10px] font-bold text-white">{v.companyName?.charAt(0)}</span>
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-900">{v.companyName}</p>
                          <p className="text-xs text-gray-500">{v.vendorCode} • {v.city}{v.state ? `, ${v.state}` : ''}</p>
                          <p className="text-xs text-gray-400">{v.client}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2">
                        <span className={`text-lg font-bold ${getScoreColor(v.scores.total).split(' ')[0]}`}>
                          {v.scores.total}
                        </span>
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${badge.color}`}>
                          {badge.label}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <p className="text-sm text-gray-900">{v.leadTimeDays}d</p>
                      <p className="text-xs text-gray-400">Score: {v.scores.leadTime}</p>
                    </td>
                    <td className="px-3 py-3">
                      <p className="text-sm text-gray-900">{v.onTimeRate}%</p>
                      <p className="text-xs text-gray-400">Score: {v.scores.onTimeDelivery}</p>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-1">
                        <Star className="h-3 w-3 text-yellow-500" />
                        <span className="text-sm text-gray-900">{v.averageRating.toFixed(1)}</span>
                      </div>
                      <p className="text-xs text-gray-400">Score: {v.scores.rating}</p>
                    </td>
                    <td className="px-3 py-3">
                      <p className="text-sm text-gray-900">{v.slaComplianceRate}%</p>
                      <p className="text-xs text-gray-400">Score: {v.scores.sla}</p>
                    </td>
                    <td className="px-3 py-3">
                      <p className="text-sm font-medium text-gray-900">{v.totalOrders}</p>
                      <p className="text-xs text-gray-500">{v.completedOrders} done • {v.cancelledOrders} cancelled</p>
                    </td>
                    <td className="px-3 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                        v.status === 'active' ? 'bg-green-100 text-green-700' :
                        v.status === 'approved' ? 'bg-blue-100 text-blue-700' :
                        v.status === 'blocked' ? 'bg-red-100 text-red-700' :
                        'bg-gray-100 text-gray-600'
                      }`}>
                        {v.status}
                      </span>
                    </td>
                  </tr>
                )
              })}
              {sorted.length === 0 && (
                <tr><td colSpan={9} className="px-4 py-12 text-center text-gray-400">No vendors found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Scoring Info */}
      <div className="card p-4">
        <p className="text-xs text-gray-500">
          Scoring weights (no pricing): Lead Time 30% • On-Time Delivery 30% • Rating 20% • SLA Compliance 20%. Score range: 0–100.
        </p>
      </div>
    </div>
  )
}
