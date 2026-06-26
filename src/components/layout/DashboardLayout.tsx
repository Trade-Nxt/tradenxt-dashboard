import { ReactNode, useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { 
  LayoutDashboard, 
  Users, 
  FolderTree,
  Package, 
  ShoppingCart,
  FileText,
  BarChart3, 
  LogOut,
  Menu,
  X,
  Hash,
  Truck,
  IndianRupee,
  ScrollText,
  GitCompare,
  Building2,
  ClipboardList,
  Upload,
  Zap,
  Settings,
  CreditCard,
  Percent,
  Wallet,
  History
} from 'lucide-react'
import { useAuthStore } from '@/stores/authStore'
import { cn } from '@/lib/utils'

interface DashboardLayoutProps {
  children: ReactNode
}

const navigation = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Customers', href: '/customers', icon: Users },
  { name: 'Vendors', href: '/vendors', icon: Building2 },
  { name: 'Invoice Settings', href: '/invoice-settings', icon: Settings },
  { name: 'Categories', href: '/categories', icon: FolderTree },
  { name: 'Products', href: '/products', icon: Package },
  { name: 'Orders', href: '/orders', icon: ShoppingCart },
  { name: 'Inbound Invoices', href: '/invoices', icon: FileText },
  { name: 'Payments', href: '/payments', icon: CreditCard },
  { name: 'Margins', href: '/margins', icon: Percent },
  { name: 'Escrow Wallet', href: '/wallet', icon: Wallet },
  { name: 'Transactions', href: '/transactions', icon: History },
  { name: 'Challans', href: '/challans', icon: Truck },
  { name: 'Reports', href: '/reports', icon: BarChart3 },
  { name: 'HSN Codes', href: '/hsn', icon: Hash },
  { name: 'Vendor Rate Cards', href: '/vendor-rate-cards', icon: IndianRupee },
  { name: 'Rate Contracts', href: '/vendor-rate-contracts', icon: ScrollText },
  { name: 'Vendor Compare', href: '/vendor-comparison', icon: GitCompare },
  { name: 'Onboarding Requests', href: '/vendor-requests', icon: ClipboardList },
  { name: 'Catalog Uploads', href: '/vendor-catalog-uploads', icon: Upload },
]

const UPCOMING_FEATURES = [
  'Client Rate Cards',
  'Audit Log',
]

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [pendingCount, setPendingCount] = useState(0)
  const [showUpcoming, setShowUpcoming] = useState(false)
  const upcomingRef = useRef<HTMLDivElement>(null)
  const location = useLocation()
  const { user, logout, checkAuth } = useAuthStore()

  useEffect(() => { checkAuth() }, [checkAuth])

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (upcomingRef.current && !upcomingRef.current.contains(e.target as Node)) {
        setShowUpcoming(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    const fetchPendingCount = async () => {
      try {
        const { api } = await import('@/services/api')
        const res = await api.get('/vendor-requests', { params: { status: 'pending', limit: 1 } })
        setPendingCount(res.data.pagination?.total || 0)
      } catch { /* silent */ }
    }
    fetchPendingCount()
  }, [location.pathname])

  const NavLink = ({ item, onClick }: { item: typeof navigation[0]; onClick?: () => void }) => {
    const isActive = location.pathname === item.href || location.pathname.startsWith(item.href + '/')
    return (
      <Link
        to={item.href}
        onClick={onClick}
        className={cn(
          'group flex items-center justify-between px-2 py-2 text-sm font-medium rounded-md',
          isActive ? 'bg-primary-100 text-primary-900' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
        )}
      >
        <span className="flex items-center">
          <item.icon className="mr-3 h-5 w-5" />
          {item.name}
        </span>
        {item.badge && pendingCount > 0 && (
          <span className="ml-auto inline-flex items-center justify-center px-2 py-0.5 text-xs font-bold bg-red-500 text-white rounded-full min-w-[20px]">
            {pendingCount}
          </span>
        )}
      </Link>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile sidebar */}
      <div className={cn('fixed inset-0 z-50 lg:hidden', sidebarOpen ? 'block' : 'hidden')}>
        <div className="fixed inset-0 bg-gray-600 bg-opacity-75" onClick={() => setSidebarOpen(false)} />
        <div className="fixed inset-y-0 left-0 flex w-64 flex-col bg-white">
          <div className="flex h-16 items-center justify-between px-4">
            <img src="/logo.png" alt="TradeNXT ™" className="h-10 w-auto object-contain" />
            <button onClick={() => setSidebarOpen(false)}><X className="h-6 w-6" /></button>
          </div>
          <nav className="flex-1 space-y-1 px-2 py-4 overflow-y-auto">
            {navigation.map(item => (
              <NavLink key={item.name} item={item} onClick={() => setSidebarOpen(false)} />
            ))}
          </nav>
        </div>
      </div>

      {/* Desktop sidebar */}
      <div className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-64 lg:flex-col">
        <div className="flex flex-col flex-grow bg-white border-r border-gray-200 overflow-y-auto">
          <div className="flex h-16 items-center px-4 flex-shrink-0">
            <img src="/logo.png" alt="TradeNXT ™" className="h-10 w-auto object-contain" />
          </div>
          <nav className="flex-1 space-y-1 px-2 py-4">
            {navigation.map(item => (
              <NavLink key={item.name} item={item} />
            ))}
          </nav>
        </div>
      </div>

      {/* Main content */}
      <div className="lg:pl-64">
        {/* Top bar */}
        <div className="sticky top-0 z-40 flex h-16 shrink-0 items-center gap-x-4 border-b border-gray-200 bg-white px-4 shadow-sm sm:gap-x-6 sm:px-6 lg:px-8">
          <button type="button" className="-m-2.5 p-2.5 text-gray-700 lg:hidden" onClick={() => setSidebarOpen(true)}>
            <Menu className="h-6 w-6" />
          </button>
          <div className="flex flex-1 gap-x-4 self-stretch lg:gap-x-6">
            <div className="flex flex-1" />
            <div className="flex items-center gap-x-4 lg:gap-x-6">
              <div className="flex items-center gap-x-3">
                {/* Upcoming features */}
                <div ref={upcomingRef} className="relative">
                  <button
                    onClick={() => setShowUpcoming(v => !v)}
                    className="relative flex items-center justify-center w-8 h-8 rounded-full bg-amber-100 hover:bg-amber-200 text-amber-700 font-bold text-sm"
                    title="Upcoming Features"
                  >
                    <Zap className="h-4 w-4" />
                    <span className="absolute -top-1 -right-1 flex items-center justify-center w-3.5 h-3.5 bg-amber-500 text-white text-[9px] font-bold rounded-full">!</span>
                  </button>
                  {showUpcoming && (
                    <div className="absolute right-0 mt-2 w-56 bg-white border border-gray-200 rounded-lg shadow-lg z-50 p-3">
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Upcoming Features</p>
                      <ul className="space-y-1">
                        {UPCOMING_FEATURES.map(f => (
                          <li key={f} className="flex items-center gap-2 text-sm text-gray-700">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 flex-shrink-0" />
                            {f}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
                {user?.displayRole && (
                  <span className="inline-flex items-center px-2.5 py-1 text-xs font-medium bg-primary-100 text-primary-800 rounded-full">
                    {user.displayRole}
                  </span>
                )}
                <span className="text-sm font-medium text-gray-700">{user?.firstName} {user?.lastName}</span>
                <button onClick={logout} className="flex items-center gap-x-1 text-sm text-gray-500 hover:text-gray-700">
                  <LogOut className="h-4 w-4" /> Logout
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Page content */}
        <main className="py-6">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}
