import { useEffect, useState } from 'react'
import { api } from '@/services/api'
import { formatCurrency, formatDate } from '@/lib/utils'
import { Wallet, CheckCircle, XCircle, Plus, ArrowDownToLine, ArrowUpFromLine, Clock, Users, Building2, AlertTriangle, CreditCard } from 'lucide-react'

type Tab = 'overview' | 'wallets' | 'approvals' | 'bank'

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
            { key: 'bank', label: 'Bank Accounts' },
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
      {tab === 'bank' && <PlatformBankTab />}
    </div>
  )
}

// ─── Platform Overview ────────────────────────────────────────────────────────

function PlatformOverviewTab() {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showAddFunds, setShowAddFunds] = useState(false)
  const [showWithdraw, setShowWithdraw] = useState(false)
  const [amount, setAmount] = useState('')
  const [ref, setRef] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [withdrawBankId, setWithdrawBankId] = useState('')

  const bankAccounts = data?.wallet?.bankAccounts || []

  const fetch = () => {
    api.get('/wallet/admin/platform')
      .then(r => setData(r.data.data))
      .catch(e => setError(e.response?.data?.error || e.message || 'Failed to load'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetch() }, [])

  const handleAddFunds = async () => {
    if (!amount || +amount <= 0) return alert('Enter a valid amount')
    setSubmitting(true)
    try {
      const walletId = data?.wallet?._id
      await api.post('/wallet/admin/add-funds', { walletId, amount: +amount, description: 'Admin manual credit', paymentReference: ref || undefined })
      setShowAddFunds(false); setAmount(''); setRef('')
      fetch()
    } catch (e: any) { alert(e.response?.data?.error || 'Failed') }
    setSubmitting(false)
  }

  const handleWithdraw = async () => {
    if (!amount || +amount <= 0) return alert('Enter a valid amount')
    const balance = data?.wallet?.balance || 0
    if (+amount > balance) return alert(`Insufficient balance. Available: ₹${balance.toFixed(2)}`)
    if (!withdrawBankId && bankAccounts.length > 0) return alert('Select a bank account')
    setSubmitting(true)
    try {
      const walletId = data?.wallet?._id
      await api.post('/wallet/admin/withdraw', { walletId, amount: +amount, description: `Admin withdrawal`, paymentReference: ref || undefined, bankAccountId: withdrawBankId || undefined })
      setShowWithdraw(false); setAmount(''); setRef(''); setWithdrawBankId('')
      fetch()
    } catch (e: any) { alert(e.response?.data?.error || 'Failed') }
    setSubmitting(false)
  }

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
          <div className="flex items-center gap-2">
            <button onClick={() => { setShowAddFunds(true); setShowWithdraw(false) }} className="flex items-center gap-1 px-3 py-2 bg-white/20 hover:bg-white/30 rounded-lg text-sm font-medium backdrop-blur-sm transition-all">
              <ArrowDownToLine className="w-4 h-4" /> Add Funds
            </button>
            <button onClick={() => { setShowWithdraw(true); setShowAddFunds(false) }} className="flex items-center gap-1 px-3 py-2 bg-white/20 hover:bg-white/30 rounded-lg text-sm font-medium backdrop-blur-sm transition-all">
              <ArrowUpFromLine className="w-4 h-4" /> Withdraw
            </button>
          </div>
        </div>
      </div>

      {/* Add Funds / Withdraw Form */}
      {(showAddFunds || showWithdraw) && (
        <div className="card p-5 border border-primary-200 bg-primary-50 space-y-3">
          <h3 className="text-sm font-semibold text-gray-900">{showAddFunds ? 'Add Funds to Platform Wallet' : 'Withdraw from Platform Wallet'}</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Amount (₹) *</label>
              <input type="number" min="1" value={amount} onChange={e => setAmount(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm" placeholder="0.00" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Reference</label>
              <input type="text" value={ref} onChange={e => setRef(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm" placeholder="e.g. TXN12345" />
            </div>
            {showWithdraw && (
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Withdraw To</label>
                {bankAccounts.length === 0 ? (
                  <p className="text-xs text-amber-600 mt-1">No bank accounts. Add one in Bank Accounts tab.</p>
                ) : (
                  <select value={withdrawBankId} onChange={e => setWithdrawBankId(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm">
                    <option value="">Select account</option>
                    {bankAccounts.map((acc: any) => (
                      <option key={acc._id} value={acc._id}>{acc.bankName} — ****{acc.accountNumber.slice(-4)} {acc.isPrimary ? '(Primary)' : ''}</option>
                    ))}
                  </select>
                )}
              </div>
            )}
            <div className="flex items-end gap-2">
              <button onClick={showAddFunds ? handleAddFunds : handleWithdraw} disabled={submitting} className={`px-4 py-2 rounded-lg text-sm font-bold text-white ${showAddFunds ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'} disabled:opacity-50`}>
                {submitting ? 'Processing...' : showAddFunds ? 'Credit' : 'Debit'}
              </button>
              <button onClick={() => { setShowAddFunds(false); setShowWithdraw(false); setAmount(''); setRef(''); setWithdrawBankId('') }} className="px-4 py-2 border rounded-lg text-sm">Cancel</button>
            </div>
          </div>
        </div>
      )}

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
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-gray-900">{w.ownerName || '—'}</span>
                    {w.branchId ? (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-cyan-100 text-cyan-700">
                        {w.branchId.branchName || w.branchId.branchCode || 'Branch'}
                      </span>
                    ) : (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-700">HQ</span>
                    )}
                  </div>
                </td>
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

// ─── Platform Bank Accounts ───────────────────────────────────────────────────

function PlatformBankTab() {
  const [bankAccounts, setBankAccounts] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ accountName: '', accountNumber: '', ifscCode: '', bankName: '', branch: '', accountType: 'current' })
  const [submitting, setSubmitting] = useState(false)

  const fetch = () => {
    setLoading(true)
    api.get('/wallet/admin/platform')
      .then(r => setBankAccounts(r.data.data?.wallet?.bankAccounts || []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetch() }, [])

  const handleSave = async () => {
    if (!form.accountName.trim()) return alert('Account holder name is required')
    if (!form.bankName.trim()) return alert('Bank name is required')
    if (!/^[0-9]{9,18}$/.test(form.accountNumber)) return alert('Account number must be 9-18 digits')
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(form.ifscCode)) return alert('Invalid IFSC format (e.g. SBIN0001234)')
    if (!form.branch.trim()) return alert('Branch name is required')
    setSubmitting(true)
    try {
      await api.post('/wallet/admin/bank-account', form)
      setShowForm(false)
      setForm({ accountName: '', accountNumber: '', ifscCode: '', bankName: '', branch: '', accountType: 'current' })
      fetch()
    } catch (e: any) { alert(e.response?.data?.error || 'Failed') }
    setSubmitting(false)
  }

  const handleRemove = async (id: string) => {
    if (!confirm('Remove this bank account?')) return
    try {
      await api.delete(`/wallet/admin/bank-account/${id}`)
      fetch()
    } catch (e: any) { alert(e.response?.data?.error || 'Failed') }
  }

  const handleSetPrimary = async (id: string) => {
    try {
      await api.patch(`/wallet/admin/bank-account/${id}/primary`)
      fetch()
    } catch (e: any) { alert(e.response?.data?.error || 'Failed') }
  }

  if (loading) return <Loader />

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">{bankAccounts.length} bank account{bankAccounts.length !== 1 ? 's' : ''} configured</p>
        <button onClick={() => setShowForm(!showForm)} className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 text-sm font-medium">
          <Plus className="w-4 h-4" /> Add Bank Account
        </button>
      </div>

      {showForm && (
        <div className="card p-5 border border-primary-200 bg-primary-50 space-y-4">
          <h3 className="text-sm font-semibold text-gray-900">Add Platform Bank Account</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Account Holder Name *</label>
              <input type="text" value={form.accountName} onChange={e => setForm({ ...form, accountName: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Account Number *</label>
              <input type="text" value={form.accountNumber} onChange={e => setForm({ ...form, accountNumber: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">IFSC Code *</label>
              <input type="text" value={form.ifscCode} onChange={e => setForm({ ...form, ifscCode: e.target.value.toUpperCase() })} className="w-full px-3 py-2 border rounded-lg text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Bank Name *</label>
              <input type="text" value={form.bankName} onChange={e => setForm({ ...form, bankName: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Branch Name *</label>
              <input type="text" value={form.branch} onChange={e => setForm({ ...form, branch: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Account Type</label>
              <select value={form.accountType} onChange={e => setForm({ ...form, accountType: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm">
                <option value="current">Current</option>
                <option value="savings">Savings</option>
              </select>
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={handleSave} disabled={submitting} className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-bold disabled:opacity-50">
              {submitting ? 'Saving...' : 'Save'}
            </button>
            <button onClick={() => setShowForm(false)} className="px-4 py-2 border rounded-lg text-sm">Cancel</button>
          </div>
        </div>
      )}

      {bankAccounts.length === 0 ? (
        <div className="card p-12 text-center">
          <CreditCard className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">No bank accounts added yet. Add one to track withdrawal destinations.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {bankAccounts.map((acc: any) => (
            <div key={acc._id} className="card p-4 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center">
                  <Building2 className="w-5 h-5 text-indigo-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">{acc.bankName} {acc.isPrimary && <span className="text-xs bg-green-100 text-green-700 px-1.5 py-0.5 rounded-full ml-2">Primary</span>}</p>
                  <p className="text-xs text-gray-500">{acc.accountName} · ****{acc.accountNumber.slice(-4)} · {acc.ifscCode}</p>
                  <p className="text-xs text-gray-400">{acc.accountType?.charAt(0).toUpperCase() + acc.accountType?.slice(1)} Account{acc.branch ? ` · ${acc.branch}` : ''}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {!acc.isPrimary && (
                  <button onClick={() => handleSetPrimary(acc._id)} className="px-3 py-1 text-xs font-medium border border-gray-300 rounded hover:bg-gray-50">
                    Set Primary
                  </button>
                )}
                <button onClick={() => handleRemove(acc._id)} className="px-3 py-1 text-xs font-medium text-red-600 border border-red-200 rounded hover:bg-red-50">
                  Remove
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
