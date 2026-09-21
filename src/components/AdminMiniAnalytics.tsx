import { useMemo } from 'react'
import {
  BarChart3, ShoppingCart, IndianRupee, TrendingUp, Target,
  ArrowUpRight, ArrowDownRight, Users, Activity, Layers,
} from 'lucide-react'
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  pending:          { label: 'Pending',    color: '#f59e0b' },
  pending_approval: { label: 'Pending',    color: '#f59e0b' },
  approved:         { label: 'Approved',   color: '#3b82f6' },
  processing:       { label: 'Processing', color: '#8b5cf6' },
  shipped:          { label: 'Shipped',    color: '#06b6d4' },
  delivered:        { label: 'Delivered',  color: '#10b981' },
  cancelled:        { label: 'Cancelled',  color: '#ef4444' },
  rejected:         { label: 'Rejected',   color: '#ef4444' },
}

const CUSTOMER_COLORS = ['#0ea5e9', '#8b5cf6', '#f59e0b', '#10b981', '#06b6d4']

function MiniTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-lg border border-gray-200 bg-white px-3 py-2 shadow-lg text-xs">
      <p className="font-medium text-gray-500 mb-1">{label}</p>
      {payload.map((e: any, i: number) => (
        <p key={i} className="font-semibold" style={{ color: e.color ?? e.fill }}>
          {e.name}:{' '}
          {String(e.name).toLowerCase().includes('revenue') ? '₹' : ''}
          {Number(e.value).toLocaleString('en-IN')}
        </p>
      ))}
    </div>
  )
}

// Aggregate daily trend rows into calendar months
function buildMonthly(trends: any[], monthsBack: number, count: number) {
  const now = new Date()
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (monthsBack - 1 - i), 1)
    const m = d.getMonth() + 1
    const y = d.getFullYear()
    const rows = trends.filter(t => t._id.month === m && t._id.year === y)
    return {
      name: MONTHS[d.getMonth()],
      month: m, year: y,
      Orders: rows.reduce((s, r) => s + r.orderCount, 0),
      Revenue: Math.round(rows.reduce((s, r) => s + (r.totalValue || 0), 0)),
    }
  })
}

interface Props {
  dashData: any // full raw response from /admin/dashboard + orderTrends merged in
}

export default function AdminMiniAnalytics({ dashData }: Props) {
  const orderTrends: any[] = dashData?.orderTrends || []

  // Last 3 calendar months
  const monthly = useMemo(() => buildMonthly(orderTrends, 3, 3), [orderTrends])
  // Previous 3 calendar months (months 4–6 ago) for growth comparison
  const prevMonthly = useMemo(() => buildMonthly(orderTrends, 6, 3), [orderTrends])

  const stats = useMemo(() => {
    const totalOrders = monthly.reduce((s, m) => s + m.Orders, 0)
    const totalRevenue = monthly.reduce((s, m) => s + m.Revenue, 0)
    const avgOrderValue = totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0

    const prevOrders = prevMonthly.reduce((s, m) => s + m.Orders, 0)
    const prevRevenue = prevMonthly.reduce((s, m) => s + m.Revenue, 0)

    const orderGrowth = prevOrders > 0 ? ((totalOrders - prevOrders) / prevOrders) * 100 : null
    const revenueGrowth = prevRevenue > 0 ? ((totalRevenue - prevRevenue) / prevRevenue) * 100 : null

    // Status distribution is scoped to last 90 days on the server — use it as-is
    const dist: any[] = dashData?.orderStatusDistribution || []
    const distTotal = dist.reduce((s, d) => s + d.count, 0)
    const delivered = dist.filter(d => d._id === 'delivered').reduce((s, d) => s + d.count, 0)
    const inProgress = dist.filter(d => ['approved', 'processing', 'shipped'].includes(d._id)).reduce((s, d) => s + d.count, 0)
    const pending = dist.filter(d => ['pending', 'pending_approval'].includes(d._id)).reduce((s, d) => s + d.count, 0)
    const fulfillment = distTotal > 0 ? (delivered / distTotal) * 100 : 0

    return { totalOrders, totalRevenue, avgOrderValue, orderGrowth, revenueGrowth, fulfillment, inProgress, pending, distTotal }
  }, [monthly, prevMonthly, dashData])

  // Merge pending + pending_approval into one slice for the donut
  const statusData = useMemo(() => {
    const dist: any[] = dashData?.orderStatusDistribution || []
    const merged: Record<string, { label: string; color: string; count: number }> = {}
    dist.forEach(d => {
      const cfg = STATUS_CONFIG[d._id]
      if (!cfg) return
      if (!merged[cfg.label]) merged[cfg.label] = { ...cfg, count: 0 }
      merged[cfg.label].count += d.count
    })
    return Object.values(merged).sort((a, b) => b.count - a.count)
  }, [dashData])

  // Top customers — already from this month on the server
  const topCustomers = useMemo(() => {
    return (dashData?.topCustomers || []).slice(0, 5).map((c: any, i: number) => ({
      name: c.companyName?.split(' ').slice(0, 2).join(' ') || `Customer ${i + 1}`,
      Revenue: Math.round(c.totalValue || 0),
      Orders: c.totalOrders || 0,
      color: CUSTOMER_COLORS[i % CUSTOMER_COLORS.length],
    }))
  }, [dashData])

  if (!dashData) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex items-center justify-center h-24">
          <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
        </div>
      </div>
    )
  }

  const kpis = [
    { label: 'Total Orders',     value: stats.totalOrders.toLocaleString(),                icon: ShoppingCart, color: '#0ea5e9', change: stats.orderGrowth },
    { label: 'Total Revenue',    value: `₹${stats.totalRevenue.toLocaleString('en-IN')}`,  icon: IndianRupee,  color: '#10b981', change: stats.revenueGrowth },
    { label: 'Avg Order Value',  value: `₹${stats.avgOrderValue.toLocaleString('en-IN')}`, icon: TrendingUp,   color: '#f59e0b', change: null },
    { label: 'Fulfillment Rate', value: `${stats.fulfillment.toFixed(0)}%`,                icon: Target,       color: '#8b5cf6', change: null },
  ]

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">

      {/* Header */}
      <div className="flex items-center gap-3 px-5 py-4 border-b border-gray-100"
        style={{ background: 'linear-gradient(135deg,#f8fafc 0%,#ffffff 100%)' }}>
        <div className="w-8 h-8 rounded-lg flex items-center justify-center"
          style={{ background: 'linear-gradient(135deg,#0ea5e9,#8b5cf6)' }}>
          <BarChart3 className="w-4 h-4 text-white" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-gray-900">Analytics Overview</h3>
          <p className="text-[11px] text-gray-400">Last 3 months · vs previous 3 months</p>
        </div>
      </div>

      <div className="p-5 space-y-5">

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {kpis.map((k) => (
            <div key={k.label}
              className="relative p-4 rounded-xl border border-gray-100 hover:border-gray-200 hover:shadow-md transition-all duration-200 overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-0.5 rounded-t-xl" style={{ background: k.color }} />
              <div className="flex items-center justify-between mb-2">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: `${k.color}18` }}>
                  <k.icon className="w-4 h-4" style={{ color: k.color }} />
                </div>
                {k.change !== null && k.change !== undefined && (
                  <span className={`flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                    k.change >= 0 ? 'text-emerald-600 bg-emerald-50' : 'text-red-500 bg-red-50'
                  }`}>
                    {k.change >= 0 ? <ArrowUpRight className="w-2.5 h-2.5" /> : <ArrowDownRight className="w-2.5 h-2.5" />}
                    {Math.abs(k.change).toFixed(0)}%
                  </span>
                )}
              </div>
              <p className="text-lg font-extrabold text-gray-900 leading-tight">{k.value}</p>
              <p className="text-[10px] text-gray-400 font-medium mt-0.5 uppercase tracking-wide">{k.label}</p>
            </div>
          ))}
        </div>

        {/* Revenue Trend + Monthly Orders */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl border border-gray-100 p-4 hover:shadow-md transition-all">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-md flex items-center justify-center" style={{ background: '#0ea5e912' }}>
                  <TrendingUp className="w-3.5 h-3.5" style={{ color: '#0ea5e9' }} />
                </div>
                <p className="text-xs font-semibold text-gray-700">Revenue Trend</p>
              </div>
              <p className="text-[10px] text-gray-400">3 months</p>
            </div>
            <div className="h-36">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthly} margin={{ top: 4, right: 4, left: -10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="adminRevGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#0ea5e9" stopOpacity={0.2} />
                      <stop offset="100%" stopColor="#0ea5e9" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 9, fill: '#94a3b8' }} axisLine={false} tickLine={false} allowDecimals={false}
                    tickFormatter={v => v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`} />
                  <Tooltip content={<MiniTooltip />} />
                  <Area type="monotone" dataKey="Revenue" name="Revenue" stroke="#0ea5e9" strokeWidth={2.5}
                    fill="url(#adminRevGrad)"
                    dot={{ r: 4, fill: '#0ea5e9', stroke: '#fff', strokeWidth: 2 }}
                    activeDot={{ r: 5, fill: '#0ea5e9', stroke: '#fff', strokeWidth: 2 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-xl border border-gray-100 p-4 hover:shadow-md transition-all">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-md flex items-center justify-center" style={{ background: '#8b5cf612' }}>
                  <ShoppingCart className="w-3.5 h-3.5 text-violet-500" />
                </div>
                <p className="text-xs font-semibold text-gray-700">Monthly Orders</p>
              </div>
              <p className="text-[10px] text-gray-400">{stats.totalOrders} total</p>
            </div>
            <div className="h-36">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthly} margin={{ top: 4, right: 4, left: -10, bottom: 0 }} barCategoryGap="30%">
                  <defs>
                    <linearGradient id="adminBarGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#a78bfa" />
                      <stop offset="100%" stopColor="#7c3aed" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 9, fill: '#94a3b8' }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip content={<MiniTooltip />} cursor={{ fill: '#f8fafc', radius: 6 }} />
                  <Bar dataKey="Orders" name="Orders" fill="url(#adminBarGrad)" radius={[6, 6, 0, 0]} maxBarSize={36} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Order Status Donut + Top Customers */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-4 rounded-xl border border-gray-100 p-4 hover:shadow-md transition-all">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-6 h-6 rounded-md flex items-center justify-center" style={{ background: '#f59e0b12' }}>
                <Activity className="w-3.5 h-3.5 text-amber-500" />
              </div>
              <p className="text-xs font-semibold text-gray-700">Order Status</p>
              <span className="text-[10px] text-gray-400 ml-auto">last 90 days</span>
            </div>
            {statusData.length > 0 ? (
              <>
                <div className="relative h-28">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={statusData} cx="50%" cy="50%" innerRadius={30} outerRadius={46}
                        paddingAngle={3} dataKey="count" stroke="#fff" strokeWidth={2}>
                        {statusData.map((e, i) => <Cell key={i} fill={e.color} />)}
                      </Pie>
                      <Tooltip formatter={(v: any, n: any) => [v, n]} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <p className="text-base font-extrabold text-gray-900 leading-none">{stats.distTotal}</p>
                    <p className="text-[8px] text-gray-400 font-medium uppercase">orders</p>
                  </div>
                </div>
                <div className="mt-2 space-y-1">
                  {statusData.map(s => (
                    <div key={s.label} className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-sm flex-shrink-0" style={{ background: s.color }} />
                      <span className="text-[10px] text-gray-500 flex-1 truncate">{s.label}</span>
                      <span className="text-[10px] font-bold text-gray-700">{s.count}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="h-36 flex items-center justify-center text-xs text-gray-300">No data</div>
            )}
          </div>

          <div className="lg:col-span-8 rounded-xl border border-gray-100 p-4 hover:shadow-md transition-all">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-6 h-6 rounded-md flex items-center justify-center" style={{ background: '#10b98112' }}>
                <Users className="w-3.5 h-3.5 text-emerald-500" />
              </div>
              <p className="text-xs font-semibold text-gray-700">Top Customers</p>
              <span className="text-[10px] text-gray-400 ml-auto">by revenue · this month</span>
            </div>
            {topCustomers.length > 0 ? (
              <div className="h-36">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={topCustomers} layout="vertical"
                    margin={{ top: 0, right: 8, left: 0, bottom: 0 }} barCategoryGap="20%">
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 9, fill: '#94a3b8' }} axisLine={false} tickLine={false}
                      tickFormatter={v => v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`} />
                    <YAxis type="category" dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }}
                      axisLine={false} tickLine={false} width={72} />
                    <Tooltip content={<MiniTooltip />} cursor={{ fill: '#f8fafc' }} />
                    <Bar dataKey="Revenue" name="Revenue" radius={[0, 6, 6, 0]} maxBarSize={18}>
                      {topCustomers.map((c: any, i: number) => <Cell key={i} fill={c.color} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-36 flex items-center justify-center text-xs text-gray-300">No data</div>
            )}
          </div>
        </div>

        {/* Quick Metrics */}
        <div className="rounded-xl border border-gray-100 p-4 hover:shadow-md transition-all">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-6 h-6 rounded-md flex items-center justify-center" style={{ background: '#ec489912' }}>
              <Layers className="w-3.5 h-3.5 text-pink-500" />
            </div>
            <p className="text-xs font-semibold text-gray-700">Quick Metrics</p>
            <span className="text-[10px] text-gray-400 ml-auto">last 90 days</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { label: 'Fulfillment Rate', value: `${stats.fulfillment.toFixed(0)}%`,  color: '#10b981', pct: stats.fulfillment },
              { label: 'In Progress',      value: `${stats.inProgress} orders`,         color: '#8b5cf6', pct: stats.distTotal > 0 ? (stats.inProgress / stats.distTotal) * 100 : 0 },
              { label: 'Pending Action',   value: `${stats.pending} orders`,            color: '#f59e0b', pct: stats.distTotal > 0 ? (stats.pending  / stats.distTotal) * 100 : 0 },
            ].map(m => (
              <div key={m.label}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] text-gray-500">{m.label}</span>
                  <span className="text-[11px] font-bold text-gray-800">{m.value}</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-1.5 overflow-hidden">
                  <div className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${Math.min(100, m.pct)}%`, background: m.color }} />
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  )
}
