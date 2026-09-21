import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Users, Package, ShoppingCart, TrendingUp, Clock, ClipboardList, Sparkles, CalendarDays, ChevronRight, ArrowUpRight } from 'lucide-react'
import { dashboardApi } from '@/services/api'
import { DashboardStats, Order } from '@/types'
import { formatCurrency } from '@/lib/utils'
import AdminMiniAnalytics from '@/components/AdminMiniAnalytics'

export default function DashboardPage() {
  const navigate = useNavigate()
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [recentOrders, setRecentOrders] = useState<Order[]>([])
  const [dashRaw, setDashRaw] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [dashRes, analyticsRes] = await Promise.all([
          dashboardApi.getStats(),
          dashboardApi.getOrderAnalytics('180'),
        ])
        const data = dashRes.data as any
        const analyticsData = analyticsRes.data as any

        setDashRaw({ ...data, orderTrends: analyticsData?.orderTrends || [] })

        if (data.summary) {
          setStats({
            totalCustomers: data.summary.totalCustomers,
            totalProducts: data.summary.totalProducts,
            totalOrders: data.summary.totalOrders,
            pendingOrders: data.summary.pendingOrders,
            totalRevenue: data.summary.totalRevenue,
            monthlyRevenue: data.summary.monthlyRevenue,
            monthlyOrders: data.summary.monthlyOrders,
            todayOrders: data.summary.todayOrders,
            averageOrderValue: data.summary.averageOrderValue,
          } as any)
        }
        if (data.recentOrders) {
          setRecentOrders(data.recentOrders.map((order: any) => ({
            ...order,
            customer: order.customerId,
            total: order.totals?.grandTotal || 0
          })))
        }
      } catch (error) {
        console.error('Failed to fetch dashboard data:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  const statCards = [
    {
      name: 'Total Customers',
      value: stats?.totalCustomers || 0,
      icon: Users,
      color: '#3b82f6',
      bg: 'from-blue-500 to-blue-600',
      sub: 'Registered accounts',
    },
    {
      name: 'Total Products',
      value: stats?.totalProducts || 0,
      icon: Package,
      color: '#10b981',
      bg: 'from-emerald-500 to-emerald-600',
      sub: 'Active in catalog',
    },
    {
      name: 'Total Orders',
      value: stats?.totalOrders || 0,
      icon: ShoppingCart,
      color: '#8b5cf6',
      bg: 'from-violet-500 to-violet-600',
      sub: 'All time',
    },
    {
      name: 'Pending Orders',
      value: stats?.pendingOrders || 0,
      icon: Clock,
      color: '#f59e0b',
      bg: 'from-amber-500 to-orange-500',
      sub: 'Awaiting action',
      urgent: (stats?.pendingOrders || 0) > 0,
    },
  ]

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800'
      case 'approved': return 'bg-green-100 text-green-800'
      case 'rejected': return 'bg-red-100 text-red-800'
      case 'processing': return 'bg-blue-100 text-blue-800'
      case 'shipped': return 'bg-indigo-100 text-indigo-800'
      case 'delivered': return 'bg-green-100 text-green-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const now = new Date()
  const timeLabel = now.getHours() < 12 ? 'Good morning' : now.getHours() < 17 ? 'Good afternoon' : 'Good evening'
  const dateLabel = now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-2xl overflow-hidden" style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e3a5f 50%, #0f2d4a 100%)' }}>
        <div className="px-7 py-6 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Sparkles className="w-4 h-4 text-sky-400" />
              <span className="text-sky-400 text-xs font-semibold uppercase tracking-widest">Admin Dashboard</span>
            </div>
            <h1 className="text-2xl font-bold text-white mb-1">{timeLabel}, Admin 👋</h1>
            <p className="text-slate-400 text-sm">Here's what's happening across TradeNXT today.</p>
          </div>
          <div className="hidden sm:flex flex-col items-end gap-2">
            <div className="flex items-center gap-2 bg-white/10 border border-white/20 rounded-xl px-4 py-2">
              <CalendarDays className="w-4 h-4 text-sky-300" />
              <span className="text-white text-xs font-medium">{dateLabel}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-emerald-400 text-[11px] font-medium">All systems operational</span>
            </div>
          </div>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((item) => (
          <div key={item.name}
            className={`relative bg-white rounded-2xl border overflow-hidden hover:shadow-lg transition-all duration-300 hover:-translate-y-0.5 ${
              item.urgent ? 'border-amber-300 ring-1 ring-amber-200' : 'border-gray-100'
            }`}>
            {/* top accent */}
            <div className={`h-1 w-full bg-gradient-to-r ${item.bg}`} />
            <div className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium text-gray-500 mb-1">{item.name}</p>
                  <p className="text-3xl font-extrabold text-gray-900">{item.value.toLocaleString()}</p>
                  <p className="text-[11px] text-gray-400 mt-1">{item.sub}</p>
                </div>
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center bg-gradient-to-br ${item.bg} shadow-md`}>
                  <item.icon className="w-5 h-5 text-white" />
                </div>
              </div>
              {item.urgent && (
                <div className="mt-3 flex items-center gap-1.5 text-[11px] text-amber-600 font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                  Requires attention
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Revenue Panel */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="sm:col-span-2 rounded-2xl border border-gray-100 bg-white overflow-hidden hover:shadow-lg transition-all duration-300">
          <div className="px-5 pt-5 pb-4 border-b border-gray-50">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-0.5">Revenue</p>
            <div className="flex items-end gap-4">
              <div>
                <p className="text-[11px] text-gray-400 mb-0.5">Total (all time)</p>
                <p className="text-2xl font-extrabold text-gray-900">{formatCurrency(stats?.totalRevenue || 0)}</p>
              </div>
              <div className="pb-0.5">
                <p className="text-[11px] text-gray-400 mb-0.5">This month</p>
                <p className="text-lg font-bold text-emerald-600">{formatCurrency(stats?.monthlyRevenue || 0)}</p>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 divide-x divide-gray-50">
            <div className="px-5 py-4">
              <p className="text-[11px] text-gray-400 mb-1">Monthly Orders</p>
              <p className="text-xl font-extrabold text-gray-900">{(stats as any)?.monthlyOrders ?? '—'}</p>
            </div>
            <div className="px-5 py-4">
              <p className="text-[11px] text-gray-400 mb-1">Today's Orders</p>
              <p className="text-xl font-extrabold text-gray-900">{(stats as any)?.todayOrders ?? '—'}</p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl overflow-hidden" style={{ background: 'linear-gradient(135deg,#0f172a 0%,#1e3a5f 100%)' }}>
          <div className="p-5 h-full flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center mb-3">
                <TrendingUp className="w-5 h-5 text-sky-300" />
              </div>
              <p className="text-white font-bold text-base mb-1">Avg Order Value</p>
              <p className="text-sky-300 text-2xl font-extrabold">
                {formatCurrency((stats as any)?.averageOrderValue || 0)}
              </p>
            </div>
            <p className="text-slate-400 text-[11px] mt-4">Across all {stats?.totalOrders?.toLocaleString() || 0} orders</p>
          </div>
        </div>
      </div>

      {/* Mini Analytics */}
      <AdminMiniAnalytics dashData={dashRaw} />

      {/* Recent Orders */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden hover:shadow-lg transition-all duration-300">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div>
            <h3 className="text-sm font-bold text-gray-900">Recent Orders</h3>
            <p className="text-[11px] text-gray-400 mt-0.5">Last {recentOrders.length} orders across all customers</p>
          </div>
          <button
            onClick={() => navigate('/orders')}
            className="flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 transition-colors"
          >
            View all <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {recentOrders.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 text-gray-400">
            <ShoppingCart className="w-10 h-10 mb-3 opacity-30" />
            <p className="text-sm">No recent orders found</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {recentOrders.map((order) => (
              <div
                key={order._id}
                onClick={() => navigate(`/orders/${order._id}`)}
                className="flex items-center gap-4 px-5 py-3.5 hover:bg-slate-50 cursor-pointer transition-colors group"
              >
                {/* Avatar */}
                <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 text-white text-xs font-bold shadow-sm"
                  style={{ background: 'linear-gradient(135deg,#0ea5e9,#8b5cf6)' }}>
                  {(order.customer?.companyName || order.customer?.name || 'N')
                    .split(' ').slice(0, 2).map((w: string) => w[0]).join('').toUpperCase()}
                </div>

                {/* Order info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-gray-900">{order.orderNumber}</span>
                    {order.orderType === 'adhoc' && (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700 border border-amber-200">
                        <ClipboardList className="w-2.5 h-2.5" /> Ad-Hoc
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-gray-400 truncate">
                    {order.customer?.companyName || order.customer?.name || 'N/A'}
                    {order.createdAt && ` · ${new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`}
                  </p>
                </div>

                {/* Amount */}
                <div className="text-right flex-shrink-0">
                  <p className="text-sm font-bold text-gray-900">{formatCurrency(order.total)}</p>
                </div>

                {/* Status */}
                <span className={`inline-flex px-2.5 py-1 text-[11px] font-semibold rounded-full flex-shrink-0 ${getStatusColor(order.status)}`}>
                  {order.status.replace(/_/g, ' ').replace(/\b\w/g, (c: string) => c.toUpperCase())}
                </span>

                <ArrowUpRight className="w-3.5 h-3.5 text-gray-300 group-hover:text-gray-500 flex-shrink-0 transition-colors" />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}