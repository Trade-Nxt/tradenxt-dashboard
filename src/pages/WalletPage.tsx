import { useEffect, useState } from 'react'
import { api } from '@/services/api'
import { formatCurrency, formatDate } from '@/lib/utils'
import { Wallet, CheckCircle, XCircle, Plus, ArrowDownToLine, ArrowUpFromLine, Clock, Users, Building2, AlertTriangle } from 'lucide-react'

type Tab = 'overview' | 'wallets' | 'approvals'

export default function WalletPage() {
  const [tab, setTab] = useState<Tab>('overview')

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Escrow Wallet</h1>
        <p className="text-gray-600">Manage platform escrow, client & vendor wallets, and fund approvals.</p>
      </div>

      <div className="border-b border-gray-200">
        <nav className="flex gap-6">
          {([
            { key: 'overview', label: 'Platform Overview' },
            { key: 'wallets', label: 'All Wallets' },
            { key: 'approvals', label: 'Pending Approvals' },
          ] as { key: Tab; label: string }[]).map(t => (
            <button key={t.key} onClick={() => setTab(t.key)} className={`pb-3 text-sm font-medium border-b-2 transition-colors ${tab === t.key ? 'border-primary-600 text-primary-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
              {t.label}
            </button>
          ))}
        </nav>
      </div>

      {tab === 'overview' && <PlatformOverviewTab />}
      {tab === 'wallets' && <AllWalletsTab />}
      {tab === 'approvals' && <PendingApprovalsTab />}
    </div>
  )
}

// ─── Platform Overview ────────────────────────────────────────────────────────

function PlatformOverviewTab() {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/wallet/admin/platform')
      .then(r => setData(r.data.data))
      .catch(e => setError(e.response?.data?.error || e.message || 'Failed to load'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <Loader />
  if (error) return <div className="card p-8 text-center"><AlertTriangle className="w-10 h-10 text-amber-400 mx-auto mb-2" /><p className="text-gray-600 text-sm">{error}</p></div>
  if (!data) return <div className="card p-8 text-center"><Wallet className="w-12 h-12 text-gray-300 mx-auto mb-3" /><p className="text-gray-500">Platform wallet will be created automatically on first transaction.</p></div>

  const wallet = data?.wallet
  const transactions = data?.transactions || []

  return (
    <div className="space-y-6">
      {/* Balance Card */}
      <div className="bg-gradient-to-br from-indigo-600 to-purple-700 rounded-2xl p-6 text-white shadow-lg">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-indigo-200 text-sm font-medium">Platform Escrow Balance</p>
            <p className="text-4xl font-bold mt-1">{formatCurrency(wallet?.balance || 0)}</p>
            <p className="text-indigo-200 text-xs mt-2">Hold Amount: {formatCurrency(wallet?.holdAmount || 0)}</p>
          </div>
          <div className="bg-white/10 p-4 rounded-xl">
            <Wallet className="w-10 h-10 text-white" />
          </div>
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="card">
        <div className="px-4 py-3 border-b border-gray-200">
          <h3 className="text-sm font-semibold text-gray-700">Recent Platform Transactions</h3>
        </div>
        {transactions.length === 0 ? (
          <p className="px-4 py-8 text-center text-gray-400 text-sm">No transactions yet</p>
        ) : (
          <div className="divide-y divide-gray-100">
            {transactions.slice(0, 20).map((txn: any) => (
              <div key={txn._id} className="px-4 py-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${txn.type === 'credit' ? 'bg-green-100' : txn.type === 'withdrawal' ? 'bg-red-100' : 'bg-blue-100'}`}>
                    {txn.type === 'credit' ? <ArrowDownToLine className="w-4 h-4 text-green-600" /> : <ArrowUpFromLine className="w-4 h-4 text-red-600" />}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">{txn.description}</p>
                    <p className="text-xs text-gray-400">{formatDate(txn.createdAt)} · {txn.paymentMode || 'internal'}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className={`text-sm font-bold ${txn.type === 'credit' ? 'text-green-600' : 'text-red-600'}`}>
                    {txn.type === 'credit' ? '+' : '-'}{formatCurrency(txn.amount)}
                  </p>
                  <p className="text-xs text-gray-400">Bal: {formatCurrency(txn.balanceAfter)}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

// ─── All Wallets ──────────────────────────────────────────────────────────────

function AllWalletsTab() {
  const [wallets, setWallets] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('')
  const [showAddFunds, setShowAddFunds] = useState<string | null>(null)
  const [addAmount, setAddAmount] = useState(0)
  const [addRef, setAddRef] = useState('')

  const fetch = () => {
    setLoading(true)
    const params: any = {}
    if (filter) params.ownerType = filter
    api.get('/wallet/admin/all', { params }).then(r => setWallets(r.data.data || [])).catch(() => {}).finally(() => setLoading(false))
  }

  useEffect(() => { fetch() }, [filter])

  const handleAddFunds = async (walletId: string) => {
    if (addAmount <= 0) return alert('Enter a valid amount')
    try {
      await api.post('/wallet/admin/add-funds', { walletId, amount: addAmount, description: `Admin credit`, paymentReference: addRef })
      setShowAddFunds(null)
      setAddAmount(0)
      setAddRef('')
      fetch()
    } catch (e: any) { alert(e.response?.data?.error || 'Failed') }
  }

  if (loading) return <Loader />

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <select value={filter} onChange={e => setFilter(e.target.value)} className="px-3 py-2 border rounded-lg text-sm">
          <option value="">All Types</option>
          <option value="client">Client Wallets</option>
          <option value="vendor">Vendor Wallets</option>
          <option value="platform">Platform</option>
        </select>
        <p className="text-sm text-gray-500">{wallets.length} wallets</p>
      </div>

      <div className="card overflow-hidden">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-gray-500">Owner</th>
              <th className="px-4 py-3 text-center font-medium text-gray-500">Type</th>
              <th className="px-4 py-3 text-right font-medium text-gray-500">Balance</th>
              <th className="px-4 py-3 text-right font-medium text-gray-500">On Hold</th>
              <th className="px-4 py-3 text-center font-medium text-gray-500">Bank Accounts</th>
              <th className="px-4 py-3 text-right font-medium text-gray-500">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {wallets.map(w => (
              <tr key={w._id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium text-gray-900">{w.ownerName || '—'}</td>
                <td className="px-4 py-3 text-center">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${w.ownerType === 'client' ? 'bg-blue-100 text-blue-800' : w.ownerType === 'vendor' ? 'bg-violet-100 text-violet-800' : 'bg-indigo-100 text-indigo-800'}`}>
                    {w.ownerType.toUpperCase()}
                  </span>
                </td>
                <td className="px-4 py-3 text-right font-bold text-gray-900">{formatCurrency(w.balance)}</td>
                <td className="px-4 py-3 text-right text-gray-600">{formatCurrency(w.holdAmount)}</td>
                <td className="px-4 py-3 text-center text-gray-600">{w.bankAccounts?.length || 0}</td>
                <td className="px-4 py-3 text-right">
                  {showAddFunds === w._id ? (
                    <div className="flex items-center gap-2 justify-end">
                      <input type="number" value={addAmount} onChange={e => setAddAmount(+e.target.value)} placeholder="₹" className="w-24 px-2 py-1 border rounded text-sm" />
                      <input type="text" value={addRef} onChange={e => setAddRef(e.target.value)} placeholder="Ref" className="w-24 px-2 py-1 border rounded text-sm" />
                      <button onClick={() => handleAddFunds(w._id)} className="px-2 py-1 bg-green-500 text-white rounded text-xs font-bold">Add</button>
                      <button onClick={() => setShowAddFunds(null)} className="px-2 py-1 border rounded text-xs">✕</button>
                    </div>
                  ) : (
                    <button onClick={() => setShowAddFunds(w._id)} className="px-3 py-1 text-xs font-medium bg-primary-600 text-white rounded hover:bg-primary-700">
                      <Plus className="w-3 h-3 inline mr-1" />Credit
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {wallets.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-400">No wallets created yet</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ─── Pending Approvals ────────────────────────────────────────────────────────

function PendingApprovalsTab() {
  const [pending, setPending] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const fetch = () => {
    setLoading(true)
    api.get('/wallet/admin/pending').then(r => setPending(r.data.data || [])).catch(() => {}).finally(() => setLoading(false))
  }

  useEffect(() => { fetch() }, [])

  const handleAction = async (id: string, action: 'approve' | 'reject') => {
    const rejectionReason = action === 'reject' ? prompt('Rejection reason:') : null
    if (action === 'reject' && !rejectionReason) return
    try {
      await api.post(`/wallet/admin/approve/${id}`, { action, rejectionReason })
      fetch()
    } catch (e: any) { alert(e.response?.data?.error || 'Failed') }
  }

  if (loading) return <Loader />

  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-500">{pending.length} pending approval{pending.length !== 1 ? 's' : ''}</p>

      {pending.length === 0 ? (
        <div className="card p-12 text-center">
          <CheckCircle className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">No pending fund approvals.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {pending.map(txn => (
            <div key={txn._id} className="card p-4 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center">
                  <Clock className="w-5 h-5 text-amber-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">{txn.walletId?.ownerName || '—'} <span className="text-xs text-gray-400">({txn.walletId?.ownerType})</span></p>
                  <p className="text-xs text-gray-500">{txn.description} · {txn.paymentMode} · Ref: {txn.paymentReference || '—'}</p>
                  <p className="text-xs text-gray-400">{formatDate(txn.createdAt)}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <p className="text-lg font-bold text-gray-900">{formatCurrency(txn.amount)}</p>
                <button onClick={() => handleAction(txn._id, 'approve')} className="px-3 py-1.5 text-xs font-bold bg-green-500 text-white rounded-lg hover:bg-green-600">
                  <CheckCircle className="w-3.5 h-3.5 inline mr-1" />Approve
                </button>
                <button onClick={() => handleAction(txn._id, 'reject')} className="px-3 py-1.5 text-xs font-bold bg-red-500 text-white rounded-lg hover:bg-red-600">
                  <XCircle className="w-3.5 h-3.5 inline mr-1" />Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function Loader() {
  return <div className="flex justify-center py-8"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" /></div>
}
