import { useState, useEffect, useCallback } from 'react'
import { Download, TrendingUp, Users, ShoppingCart, BarChart2, RefreshCw } from 'lucide-react'
import {
  ResponsiveContainer, AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  PieChart, Pie, Cell,
} from 'recharts'
import { reportsApi } from '@/services/api'
import { formatCurrency } from '@/lib/utils'

function getDateRange(range: string) {
  const end = new Date()
  const start = new Date()
  switch (range) {
    case 'last7days': start.setDate(end.getDate() - 7); break
    case 'last30days': start.setDate(end.getDate() - 30); break
    case 'last90days': start.setDate(end.getDate() - 90); break
    case 'last12months': start.setFullYear(end.getFullYear() - 1); break
    default: start.setDate(end.getDate() - 30)
  }
  return { startDate: start.toISOString().split('T')[0], endDate: end.toISOString() }
}

const STATUS_COLORS: Record<string, string> = {
  pending: '#f59e0b', approved: '#3b82f6', processing: '#8b5cf6',
  shipped: '#06b6d4', delivered: '#10b981', rejected: '#ef4444', cancelled: '#6b7280',
}

export default function ReportsPage() {
  const [dateRange, setDateRange] = useState('last30days')
  const [loading, setLoading] = useState(true)
  const [salesData, setSalesData] = useState<any>(null)
  const [customerData, setCustomerData] = useState<any>(null)
  const [orderStatusData, setOrderStatusData] = useState<any>(null)

  const fetchReports = useCallback(async () => {
    setLoading(true)
    const { startDate, endDate } = getDateRange(dateRange)
    const [salesRes, customerRes, orderStatusRes] = await Promise.allSettled([
      reportsApi.getSalesReport({ startDate, endDate }),
      reportsApi.getCustomerReport({ startDate, endDate }),
      reportsApi.getOrderStatusReport({ startDate, endDate }),
    ])
    if (salesRes.status === 'fulfilled') setSalesData(salesRes.value.data?.report || salesRes.value.data)
    if (customerRes.status === 'fulfilled') setCustomerData(customerRes.value.data?.report || customerRes.value.data)
    if (orderStatusRes.status === 'fulfilled') setOrderStatusData(orderStatusRes.value.data?.report || orderStatusRes.value.data)
    setLoading(false)
  }, [dateRange])

  useEffect(() => { fetchReports() }, [fetchReports])

  const summary = salesData?.summary || {}
  const customerSummary = customerData?.summary || {}

  const totalRevenue = summary.totalRevenue || 0
  const totalOrders = summary.totalOrders || 0
  const avgOrderValue = summary.averageOrderValue || 0
  const activeCustomers = customerSummary.activeCustomers || 0

  const dailySales = (salesData?.dailySales || []).map((d: any) => ({
    date: `${String(d._id?.day).padStart(2, '0')}/${String(d._id?.month).padStart(2, '0')}`,
    revenue: d.revenue || 0,
    orders: d.orderCount || 0,
  }))

  const statusDist = (orderStatusData?.statusDistribution || []).map((s: any) => ({
    name: (s._id || 'unknown').replace(/_/g, ' '),
    value: s.count,
    color: STATUS_COLORS[s._id] || '#94a3b8',
  }))

  const kpis = [
    { label: 'Total Revenue', value: formatCurrency(totalRevenue), icon: TrendingUp, gradient: 'from-blue-600 to-blue-400', bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-100' },
    { label: 'Total Orders', value: totalOrders.toLocaleString('en-IN'), icon: ShoppingCart, gradient: 'from-emerald-600 to-emerald-400', bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-100' },
    { label: 'Active Customers', value: activeCustomers.toLocaleString('en-IN'), icon: Users, gradient: 'from-violet-600 to-violet-400', bg: 'bg-violet-50', text: 'text-violet-700', border: 'border-violet-100' },
    { label: 'Avg Order Value', value: formatCurrency(Math.round(avgOrderValue)), icon: BarChart2, gradient: 'from-orange-500 to-amber-400', bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-100' },
  ]

  return (
    <div className="space-y-6">

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Reports & Analytics</h1>
          <p className="text-sm text-gray-500 mt-0.5">Business performance insights · powered by TradeNXT</p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="last7days">Last 7 days</option>
            <option value="last30days">Last 30 days</option>
            <option value="last90days">Last 90 days</option>
            <option value="last12months">Last 12 months</option>
          </select>
          <button onClick={fetchReports} className="p-2 border border-gray-300 rounded-lg bg-white hover:bg-gray-50 text-gray-600" title="Refresh">
            <RefreshCw className="h-4 w-4" />
          </button>
          <button
            onClick={() => { const { startDate, endDate } = getDateRange(dateRange); window.open(`/api/v1/reports/sales?startDate=${startDate}&endDate=${endDate}&format=csv`, '_blank') }}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Download className="h-4 w-4" /> Export
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="rounded-xl border border-gray-100 bg-white p-5 animate-pulse">
              <div className="h-4 w-24 bg-gray-200 rounded mb-3" />
              <div className="h-7 w-32 bg-gray-200 rounded" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {kpis.map((kpi) => (
            <div key={kpi.label} className={`rounded-xl border ${kpi.border} ${kpi.bg} p-5 flex items-center gap-4`}>
              <div className={`bg-gradient-to-br ${kpi.gradient} p-3 rounded-xl shadow-sm flex-shrink-0`}>
                <kpi.icon className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">{kpi.label}</p>
                <p className={`text-xl font-bold mt-0.5 ${kpi.text}`}>{kpi.value}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Revenue Trend */}
      <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between mb-1">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-gray-400">Sales Performance</p>
            <h2 className="text-base font-bold text-gray-800 mt-0.5">Revenue Trend</h2>
          </div>
        </div>
        {loading ? (
          <div className="h-64 animate-pulse bg-gray-100 rounded-lg mt-4" />
        ) : dailySales.length === 0 ? (
          <p className="text-center text-gray-400 py-16 text-sm">No data for this period</p>
        ) : (
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={dailySales} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#9ca3af' }} tickLine={false} axisLine={false} />
              <YAxis tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 11, fill: '#9ca3af' }} tickLine={false} axisLine={false} width={55} />
              <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #e5e7eb', fontSize: 12 }} formatter={(value: number) => [formatCurrency(value), 'Revenue']} />
              <Area type="monotone" dataKey="revenue" stroke="#3b82f6" strokeWidth={2.5} fill="url(#revGrad)" dot={false} activeDot={{ r: 5 }} />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Daily Orders */}
      <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
        <div className="mb-1">
          <p className="text-xs font-semibold uppercase tracking-widest text-gray-400">Order Volume</p>
          <h2 className="text-base font-bold text-gray-800 mt-0.5">Daily Orders</h2>
        </div>
        {loading ? (
          <div className="h-64 animate-pulse bg-gray-100 rounded-lg mt-4" />
        ) : dailySales.length === 0 ? (
          <p className="text-center text-gray-400 py-16 text-sm">No data for this period</p>
        ) : (
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={dailySales} margin={{ top: 10, right: 10, left: 0, bottom: 0 }} barSize={14}>
              <defs>
                <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity={1} />
                  <stop offset="100%" stopColor="#34d399" stopOpacity={0.6} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#9ca3af' }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} tickLine={false} axisLine={false} width={30} />
              <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #e5e7eb', fontSize: 12 }} formatter={(value: number) => [value, 'Orders']} />
              <Bar dataKey="orders" fill="url(#barGrad)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Order Status Breakdown */}
      <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
        <div className="mb-1">
          <p className="text-xs font-semibold uppercase tracking-widest text-gray-400">Fulfillment</p>
          <h2 className="text-base font-bold text-gray-800 mt-0.5">Order Status Breakdown</h2>
        </div>
        {loading ? (
          <div className="h-64 animate-pulse bg-gray-100 rounded-lg mt-4" />
        ) : statusDist.length === 0 ? (
          <p className="text-center text-gray-400 py-16 text-sm">No data for this period</p>
        ) : (
          <div className="flex flex-col md:flex-row items-center gap-6 mt-4">
            <ResponsiveContainer width={260} height={260}>
              <PieChart>
                <Pie data={statusDist} cx="50%" cy="50%" innerRadius={70} outerRadius={110} dataKey="value" paddingAngle={3}>
                  {statusDist.map((entry: any, i: number) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #e5e7eb', fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex flex-col gap-2 flex-1 w-full">
              {statusDist.map((s: any) => {
                const total = statusDist.reduce((a: number, b: any) => a + b.value, 0)
                const pct = total ? Math.round((s.value / total) * 100) : 0
                return (
                  <div key={s.name} className="flex items-center gap-3">
                    <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: s.color }} />
                    <span className="text-sm text-gray-600 capitalize flex-1">{s.name}</span>
                    <div className="flex-1 bg-gray-100 rounded-full h-2 overflow-hidden">
                      <div className="h-2 rounded-full" style={{ width: `${pct}%`, background: s.color }} />
                    </div>
                    <span className="text-sm font-semibold text-gray-700 w-8 text-right">{s.value}</span>
                    <span className="text-xs text-gray-400 w-8 text-right">{pct}%</span>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>

      {/* Top Products */}
      {!loading && (salesData?.topProducts || []).length > 0 && (
        <div className="rounded-xl border border-gray-100 bg-white shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-gray-400">Products</p>
              <h2 className="text-base font-bold text-gray-800 mt-0.5">Top Selling Products</h2>
            </div>
            <span className="text-xs text-gray-400">{(salesData?.topProducts || []).length} products</span>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-xs uppercase tracking-wider text-gray-400">
                  <th className="px-6 py-3 text-left font-semibold">#</th>
                  <th className="px-6 py-3 text-left font-semibold">Product</th>
                  <th className="px-6 py-3 text-left font-semibold">SKU</th>
                  <th className="px-6 py-3 text-right font-semibold">Qty Sold</th>
                  <th className="px-6 py-3 text-right font-semibold">Revenue</th>
                  <th className="px-6 py-3 text-right font-semibold">Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {(() => {
                  const products = salesData?.topProducts || []
                  const maxRev = Math.max(...products.map((p: any) => p.totalRevenue || 0), 1)
                  return products.map((p: any, i: number) => (
                    <tr key={p._id || i} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-3">
                        <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold ${i === 0 ? 'bg-amber-100 text-amber-700' : i === 1 ? 'bg-gray-100 text-gray-600' : i === 2 ? 'bg-orange-100 text-orange-600' : 'bg-gray-50 text-gray-400'}`}>{i + 1}</span>
                      </td>
                      <td className="px-6 py-3 font-medium text-gray-900">{p.name}</td>
                      <td className="px-6 py-3 text-gray-400 font-mono text-xs">{p.sku}</td>
                      <td className="px-6 py-3 text-right font-semibold text-gray-700">{(p.totalQuantity || 0).toLocaleString('en-IN')}</td>
                      <td className="px-6 py-3 text-right font-semibold text-emerald-700">{formatCurrency(p.totalRevenue || 0)}</td>
                      <td className="px-6 py-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <div className="w-20 bg-gray-100 rounded-full h-1.5 overflow-hidden">
                            <div className="h-1.5 rounded-full bg-emerald-500" style={{ width: `${Math.round(((p.totalRevenue || 0) / maxRev) * 100)}%` }} />
                          </div>
                          <span className="text-xs text-gray-400 w-8">{Math.round(((p.totalRevenue || 0) / maxRev) * 100)}%</span>
                        </div>
                      </td>
                    </tr>
                  ))
                })()}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Top Customers */}
      {!loading && (customerData?.customerPerformance || []).length > 0 && (
        <div className="rounded-xl border border-gray-100 bg-white shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-gray-400">Customers</p>
              <h2 className="text-base font-bold text-gray-800 mt-0.5">Top Customers by Revenue</h2>
            </div>
            <span className="text-xs text-gray-400">Top {Math.min((customerData?.customerPerformance || []).length, 10)}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-xs uppercase tracking-wider text-gray-400">
                  <th className="px-6 py-3 text-left font-semibold">Customer</th>
                  <th className="px-6 py-3 text-right font-semibold">Orders</th>
                  <th className="px-6 py-3 text-right font-semibold">Total Revenue</th>
                  <th className="px-6 py-3 text-right font-semibold">Avg Order Value</th>
                  <th className="px-6 py-3 text-right font-semibold">Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {(() => {
                  const customers = (customerData?.customerPerformance || []).slice(0, 10)
                  const maxVal = Math.max(...customers.map((c: any) => c.totalValue || 0), 1)
                  return customers.map((c: any, i: number) => (
                    <tr key={c._id || i} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-3">
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${i === 0 ? 'bg-amber-100 text-amber-700' : i === 1 ? 'bg-gray-100 text-gray-600' : i === 2 ? 'bg-orange-100 text-orange-600' : 'bg-blue-50 text-blue-500'}`}>{i + 1}</div>
                          <div>
                            <p className="font-semibold text-gray-900">{c.companyName}</p>
                            <p className="text-xs text-gray-400">{c.customerCode}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-3 text-right font-semibold text-gray-700">{c.orderCount}</td>
                      <td className="px-6 py-3 text-right font-bold text-blue-700">{formatCurrency(c.totalValue || 0)}</td>
                      <td className="px-6 py-3 text-right text-gray-600">{formatCurrency(Math.round(c.avgOrderValue || 0))}</td>
                      <td className="px-6 py-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <div className="w-20 bg-gray-100 rounded-full h-1.5 overflow-hidden">
                            <div className="h-1.5 rounded-full bg-blue-500" style={{ width: `${Math.round(((c.totalValue || 0) / maxVal) * 100)}%` }} />
                          </div>
                          <span className="text-xs text-gray-400 w-8">{Math.round(((c.totalValue || 0) / maxVal) * 100)}%</span>
                        </div>
                      </td>
                    </tr>
                  ))
                })()}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Customer Insights */}
      {!loading && customerData?.summary && (
        <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
          <div className="mb-4">
            <p className="text-xs font-semibold uppercase tracking-widest text-gray-400">Customers</p>
            <h2 className="text-base font-bold text-gray-800 mt-0.5">Customer Insights</h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { label: 'Active Customers', value: customerData.summary.activeCustomers || 0, color: 'text-blue-700', bg: 'bg-blue-50', border: 'border-blue-100' },
              { label: 'New Customers', value: customerData.summary.newCustomers || 0, color: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-100' },
              { label: 'Repeat Customers', value: customerData.summary.repeatCustomers || 0, color: 'text-violet-700', bg: 'bg-violet-50', border: 'border-violet-100' },
              { label: 'Avg Orders / Customer', value: (customerData.summary.avgOrdersPerCustomer || 0).toFixed(1), color: 'text-orange-700', bg: 'bg-orange-50', border: 'border-orange-100' },
            ].map((stat) => (
              <div key={stat.label} className={`rounded-xl border ${stat.border} ${stat.bg} p-4`}>
                <p className="text-xs text-gray-500 font-medium">{stat.label}</p>
                <p className={`text-2xl font-bold mt-1 ${stat.color}`}>{stat.value}</p>
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  )
}
