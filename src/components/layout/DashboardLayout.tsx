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
  ChevronsLeft,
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
  History,
  Trophy,
  Terminal,
} from 'lucide-react'
import { useAuthStore } from '@/stores/authStore'
import { cn } from '@/lib/utils'

const ALLOWED_SCRIPTS = [
  'seedDemoReadyData.js',
  'seedBasicData.js',
  'clearData.js',
  'createAdminUser.js',
  'migrateVendorRateCards.js',
]

function ServerConsole({ onClose }: { onClose: () => void }) {
  const [script, setScript] = useState(ALLOWED_SCRIPTS[0])
  const [lines, setLines] = useState<{ type: string; text: string }[]>([])
  const [running, setRunning] = useState(false)
  const outputRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (outputRef.current) outputRef.current.scrollTop = outputRef.current.scrollHeight
  }, [lines])

  const run = async () => {
    setLines([])
    setRunning(true)
    const token = localStorage.getItem('adminToken')
    const { api } = await import('@/services/api')
    const baseURL = (api.defaults.baseURL || '').replace(/\/api\/v1$/, '')
    const res = await fetch(`${baseURL}/api/v1/admin/run-script`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ script }),
    })
    const reader = res.body!.getReader()
    const decoder = new TextDecoder()
    let buf = ''
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      buf += decoder.decode(value, { stream: true })
      const parts = buf.split('\n\n')
      buf = parts.pop() ?? ''
      for (const part of parts) {
        const line = part.replace(/^data: /, '').trim()
        if (!line) continue
        try {
          const msg = JSON.parse(line)
          if (msg.type === 'exit') setRunning(false)
          else setLines(prev => [...prev, msg])
        } catch { /* ignore */ }
      }
    }
    setRunning(false)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60" onClick={onClose}>
      <div className="w-[700px] max-w-[95vw] bg-gray-950 rounded-xl shadow-2xl border border-gray-700 flex flex-col" style={{ height: '520px' }} onClick={e => e.stopPropagation()}>
        <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-700">
          <Terminal className="h-4 w-4 text-green-400" />
          <span className="text-green-400 font-mono text-sm font-semibold">Server Console</span>
          <select
            value={script}
            onChange={e => setScript(e.target.value)}
            disabled={running}
            className="ml-auto bg-gray-800 text-gray-200 text-xs font-mono border border-gray-600 rounded px-2 py-1 focus:outline-none"
          >
            {ALLOWED_SCRIPTS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <button
            onClick={run}
            disabled={running}
            className="px-3 py-1 text-xs font-mono bg-green-700 hover:bg-green-600 disabled:opacity-50 text-white rounded"
          >
            {running ? 'Running…' : '▶ Run'}
          </button>
          <button onClick={onClose} className="text-gray-400 hover:text-white text-lg leading-none ml-1">✕</button>
        </div>
        <div ref={outputRef} className="flex-1 overflow-y-auto p-4 font-mono text-xs space-y-0.5">
          {lines.length === 0 && !running && (
            <p className="text-gray-500">Select a script and press Run.</p>
          )}
          {lines.map((l, i) => (
            <pre key={i} className={cn('whitespace-pre-wrap break-all', l.type === 'stderr' ? 'text-red-400' : 'text-green-300')}>{l.text}</pre>
          ))}
          {running && <span className="text-yellow-400 animate-pulse">● running…</span>}
        </div>
      </div>
    </div>
  )
}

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
  { name: 'Vendor Rate Cards', href: '/vendor-rate-cards', icon: IndianRupee },
  { name: 'Client Rate Cards', href: '/client-rate-cards', icon: IndianRupee },
  { name: 'Rate Agreements', href: '/vendor-rate-contracts', icon: ScrollText },
  { name: 'Vendor Compare', href: '/vendor-comparison', icon: GitCompare },
  { name: 'Vendor Priority', href: '/vendor-priority', icon: Trophy },
  { name: 'Onboarding Requests', href: '/vendor-requests', icon: ClipboardList, badge: true },
  { name: 'Catalog Uploads', href: '/vendor-catalog-uploads', icon: Upload },
]

const UPCOMING_FEATURES = [
  'Audit Log',
]

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [pendingCount, setPendingCount] = useState(0)
  const [showUpcoming, setShowUpcoming] = useState(false)
  const [showConsole, setShowConsole] = useState(false)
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

  const NavLink = ({ item }: { item: typeof navigation[0] }) => {
    const isActive = location.pathname === item.href || location.pathname.startsWith(item.href + '/')
    return (
      <Link
        to={item.href}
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
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 w-[250px] flex flex-col bg-white border-r border-gray-200 transition-transform duration-300 ease-in-out',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex h-16 items-center px-4 flex-shrink-0 relative">
          <button onClick={() => setSidebarOpen(false)} className="absolute left-3 p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors">
            <ChevronsLeft className="h-5 w-5" />
          </button>
          <div className="flex-1 flex justify-center">
            <img src="/logo.png" alt="TradeNXT ™" className="h-10 w-auto object-contain" />
          </div>
        </div>
        <nav className="flex-1 space-y-1 px-2 py-4 overflow-y-auto">
          {navigation.map(item => (
            <NavLink key={item.name} item={item} />
          ))}
        </nav>
      </aside>

      {/* Main content — shifts right when sidebar is open */}
      <div className={cn(
        'flex-1 min-h-screen flex flex-col transition-all duration-300 ease-in-out',
        sidebarOpen ? 'ml-[250px]' : 'ml-0'
      )}>
        {/* Top bar */}
        <div className="sticky top-0 z-40 flex h-16 shrink-0 items-center gap-x-4 border-b border-gray-200 bg-white px-4 shadow-sm sm:gap-x-6 sm:px-6 lg:px-8">
          <button type="button" className="-m-2.5 p-2.5 text-gray-700" onClick={() => setSidebarOpen(true)}>
            <Menu className="h-6 w-6" />
          </button>
          <div className="flex flex-1 gap-x-4 self-stretch lg:gap-x-6">
            <div className="flex flex-1" />
            <div className="flex items-center gap-x-4 lg:gap-x-6">
              <div className="flex items-center gap-x-3">
                {/* Server Console — super_admin only */}
                {user?.role === 'super_admin' && (
                  <button
                    onClick={() => setShowConsole(true)}
                    className="flex items-center justify-center w-8 h-8 rounded-full bg-gray-800 hover:bg-gray-700 text-green-400"
                    title="Server Console"
                  >
                    <Terminal className="h-4 w-4" />
                  </button>
                )}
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
        <main className="flex-1 p-4 lg:p-6">
          {children}
        </main>
      </div>

      {/* Server Console modal */}
      {showConsole && <ServerConsole onClose={() => setShowConsole(false)} />}
    </div>
  )
}
