import { useEffect, useState } from 'react'
import { api } from '@/services/api'
import { formatCurrency, formatDate } from '@/lib/utils'
import { ArrowDownToLine, ArrowUpFromLine, Clock, Search } from 'lucide-react'

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [typeFilter, setTypeFilter] = useState('')
  const [ownerFilter, setOwnerFilter] = useState('')
  const [searchQuery, setSearchQuery] = useState('')

  const fetchTransactions = async () => {
    setLoading(true)
    try {
      const params: any = { limit: 100 }
      if (typeFilter) params.type = typeFilter
      if (ownerFilter) params.ownerType = ownerFilter
      const res = await api.get('/wallet/admin/transactions', { params })
      setTransactions(res.data.data || [])
    } catch {}
    setLoading(false)
  }

  useEffect(() => { fetchTransactions() }, [typeFilter, ownerFilter])

  const filtered = searchQuery
    ? transactions.filter(t => t.description?.toLowerCase().includes(searchQuery.toLowerCase()) || t.walletOwnerName?.toLowerCase().includes(searchQuery.toLowerCase()))
    : transactions

  if (loading) return <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" /></div>

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Transaction History</h1>
        <p className="text-gray-600">All wallet transactions across platform, clients, and vendors.</p>
      </div>

      {/* Filters */}
      <div className="card p-4 flex flex-wrap items-center gap-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search by description or name..."
            className="w-full pl-9 pr-3 py-2 border rounded-lg text-sm"
          />
        </div>
        <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className="px-3 py-2 border rounded-lg text-sm">
          <option value="">All Types</option>
          <option value="credit">Credits</option>
          <option value="debit">Debits</option>
          <option value="withdrawal">Withdrawals</option>
        </select>
        <select value={ownerFilter} onChange={e => setOwnerFilter(e.target.value)} className="px-3 py-2 border rounded-lg text-sm">
          <option value="">All Wallets</option>
          <option value="client">Client Wallets</option>
          <option value="vendor">Vendor Wallets</option>
          <option value="platform">Platform Wallet</option>
        </select>
        <p className="text-xs text-gray-400">{filtered.length} transactions</p>
      </div>

      {/* Transactions List */}
      {filtered.length === 0 ? (
        <div className="card p-12 text-center">
          <Clock className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">No transactions found.</p>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Txn ID</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Date</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Wallet</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Description</th>
                <th className="px-4 py-3 text-center font-medium text-gray-500">Type</th>
                <th className="px-4 py-3 text-center font-medium text-gray-500">Status</th>
                <th className="px-4 py-3 text-right font-medium text-gray-500">Amount</th>
                <th className="px-4 py-3 text-right font-medium text-gray-500">Balance After</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map(txn => (
                <tr key={txn._id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-xs font-semibold text-primary-600 whitespace-nowrap">{txn.transactionNumber || '—'}</td>
                  <td className="px-4 py-3 text-gray-600 text-xs whitespace-nowrap">{formatDate(txn.createdAt)}</td>
                  <td className="px-4 py-3">
                    <span className="font-medium text-gray-900 text-xs">{txn.walletOwnerName || '—'}</span>
                    <span className={`ml-2 px-1.5 py-0.5 rounded text-[10px] font-medium ${txn.walletOwnerType === 'client' ? 'bg-blue-100 text-blue-700' : txn.walletOwnerType === 'vendor' ? 'bg-violet-100 text-violet-700' : 'bg-indigo-100 text-indigo-700'}`}>
                      {txn.walletOwnerType?.toUpperCase()}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-700 text-xs max-w-[300px]">
                    <p>{txn.description}</p>
                    {(() => {
                      const ref = txn.referenceId?.orderNumber || txn.referenceId?.invoiceNumber;
                      const p = txn.referenceId?.placedBy;
                      if (!ref) return null;
                      if (!p) return <p className="text-gray-400 mt-0.5">Reference: {ref}</p>;
                      const parts = [`${p.firstName} ${p.lastName}`];
                      const company = p.customerId?.companyName || p.branchId?.companyName;
                      const branch = p.branchId?.branchName;
                      const role = p.userType?.replace(/_/g, ' ').replace(/\b\w/g, (c: string) => c.toUpperCase());
                      if (company) parts.push(company);
                      if (branch) parts.push(branch);
                      if (role) parts.push(role);
                      return <p className="text-gray-400 mt-0.5">This transaction was done for {ref} placed by {parts.join(' - ')}</p>;
                    })()}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                      txn.type === 'credit' ? 'bg-green-100 text-green-800' :
                      txn.type === 'hold' ? 'bg-amber-100 text-amber-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {txn.type === 'credit' ? <ArrowDownToLine className="w-3 h-3" /> :
                       txn.type === 'hold' ? <Clock className="w-3 h-3" /> :
                       <ArrowUpFromLine className="w-3 h-3" />}
                      {txn.type.toUpperCase()}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${txn.approvalStatus === 'approved' || txn.approvalStatus === 'auto_approved' ? 'bg-green-100 text-green-700' : txn.approvalStatus === 'pending' ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'}`}>
                      {txn.approvalStatus === 'auto_approved' ? 'AUTO' : txn.approvalStatus?.toUpperCase()}
                    </span>
                  </td>
                  <td className={`px-4 py-3 text-right font-bold ${txn.type === 'credit' ? 'text-green-600' : 'text-red-600'}`}>
                    {txn.type === 'credit' ? '+' : '-'}{formatCurrency(txn.amount)}
                  </td>
                  <td className="px-4 py-3 text-right text-gray-600 text-xs">{formatCurrency(txn.balanceAfter || 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
