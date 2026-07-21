import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, Download, Layers, ChevronDown, ExternalLink } from 'lucide-react';
import { invoiceService } from '@/services/invoiceService';
import { customersApi } from '@/services/api';
import { formatCurrency, formatDateTime } from '@/lib/utils';

const STATUS_COLOR: Record<string, string> = {
  paid:      'bg-green-100 text-green-800',
  sent:      'bg-blue-100 text-blue-800',
  overdue:   'bg-red-100 text-red-800',
  cancelled: 'bg-gray-100 text-gray-800',
};

const SECTION_TABS = [
  { key: 'consolidated', label: 'Consolidated Invoices', icon: Layers },
  { key: 'invoices',     label: 'Invoices',              icon: FileText },
];

const SELECT_CLS = 'w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-primary-500 focus:border-primary-500 disabled:bg-gray-50 disabled:text-gray-400';

export default function InvoicesPage() {
  const navigate = useNavigate();
  const [section, setSection] = useState<'invoices' | 'consolidated'>('consolidated');

  // Filter state — shared across both sections
  const [clients, setClients]   = useState<any[]>([]);
  const [branches, setBranches] = useState<any[]>([]);
  const [filterClient, setFilterClient]   = useState('');
  const [filterBranch, setFilterBranch]   = useState('');
  const [filterStatus, setFilterStatus]   = useState('');

  // Solo invoices
  const [invoices, setInvoices] = useState<any[]>([]);
  const [loading, setLoading]   = useState(true);
  const [page, setPage]         = useState(1);
  const [total, setTotal]       = useState(0);
  const [pages, setPages]       = useState(0);

  // Consolidated invoices
  const [consolidated, setConsolidated] = useState<any[]>([]);
  const [conLoading, setConLoading]     = useState(true);
  const [conPage, setConPage]           = useState(1);
  const [conTotal, setConTotal]         = useState(0);
  const [conPages, setConPages]         = useState(0);

  // Load clients once
  useEffect(() => {
    customersApi.getAll({ limit: 100, customerType: 'main_admin' })
      .then(r => setClients(r.data?.customers || []))
      .catch(() => {});
  }, []);

  // Load branches when client changes
  useEffect(() => {
    setBranches([]);
    setFilterBranch('');
    if (!filterClient) return;
    customersApi.getAll({ limit: 100, customerType: 'branch' })
      .then(r => {
        const all: any[] = r.data?.customers || [];
        setBranches(all.filter((b: any) =>
          b.parentCustomerId === filterClient || b.mainAdminId === filterClient
        ));
      })
      .catch(() => {});
  }, [filterClient]);

  const fetchInvoices = useCallback(async () => {
    try {
      setLoading(true);
      const params: any = { page, limit: 10 };
      if (filterStatus) params.status   = filterStatus;
      if (filterClient) params.customerId = filterClient;
      if (filterBranch) params.branchId   = filterBranch;
      const r = await invoiceService.getAllInvoices(params);
      setInvoices(r.invoices || []);
      setTotal(r.total || 0);
      setPages(r.totalPages || 0);
    } catch { /* silent */ } finally { setLoading(false); }
  }, [page, filterStatus, filterClient, filterBranch]);

  const fetchConsolidated = useCallback(async () => {
    try {
      setConLoading(true);
      const params: any = { page: conPage, limit: 10 };
      if (filterStatus) params.status   = filterStatus;
      if (filterClient) params.customerId = filterClient;
      if (filterBranch) params.branchId   = filterBranch;
      const r = await invoiceService.getConsolidatedInvoices(params);
      setConsolidated(r.invoices || []);
      setConTotal(r.total || 0);
      setConPages(r.totalPages || 0);
    } catch { /* silent */ } finally { setConLoading(false); }
  }, [conPage, filterStatus, filterClient, filterBranch]);

  useEffect(() => { setPage(1); }, [filterStatus, filterClient, filterBranch]);
  useEffect(() => { setConPage(1); }, [filterStatus, filterClient, filterBranch]);
  useEffect(() => { fetchInvoices(); }, [fetchInvoices]);
  useEffect(() => { fetchConsolidated(); }, [fetchConsolidated]);

  // Shared filter bar
  const FilterBar = () => (
    <div className="card p-4">
      <div className="flex flex-wrap gap-3">
        {/* Client */}
        <div className="relative min-w-[180px] flex-1">
          <select value={filterClient} onChange={e => setFilterClient(e.target.value)} className={SELECT_CLS}>
            <option value="">All Clients</option>
            {clients.map(c => <option key={c._id} value={c._id}>{c.companyName}</option>)}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
        </div>
        {/* Branch */}
        <div className="relative min-w-[180px] flex-1">
          <select
            value={filterBranch}
            onChange={e => setFilterBranch(e.target.value)}
            disabled={!filterClient}
            className={SELECT_CLS}
          >
            <option value="">{!filterClient ? 'Select client first' : branches.length === 0 ? 'No branches' : 'All Branches'}</option>
            {filterClient && <option value="none">Headquarters</option>}
            {branches.map(b => <option key={b._id} value={b._id}>{b.branchName || b.companyName}</option>)}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
        </div>
        {/* Status */}
        <div className="relative min-w-[150px]">
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className={SELECT_CLS}>
            <option value="">All Status</option>
            <option value="sent">Sent</option>
            <option value="paid">Paid</option>
            <option value="overdue">Overdue</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
        </div>
        {(filterClient || filterBranch || filterStatus) && (
          <button
            onClick={() => { setFilterClient(''); setFilterBranch(''); setFilterStatus(''); }}
            className="text-sm text-gray-500 hover:text-gray-700 px-3 py-2 rounded-lg hover:bg-gray-100 transition-colors"
          >
            Clear
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Invoices</h1>
          <p className="text-gray-600">Manage invoices and payments</p>
        </div>
        <button className="btn-secondary flex items-center gap-2">
          <Download className="h-4 w-4" />Export
        </button>
      </div>

      {/* Section Tabs */}
      <div className="flex gap-1 border-b border-gray-200">
        {SECTION_TABS.map(tab => (
          <button
            key={tab.key}
            onClick={() => setSection(tab.key as any)}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px ${
              section === tab.key ? 'border-primary-600 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <tab.icon className="h-4 w-4" />{tab.label}
          </button>
        ))}
      </div>

      <FilterBar />

      {/* ── INVOICES SECTION ── */}
      {section === 'invoices' && (
        <div className="card">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Invoice #</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Client / Branch & Placed By</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Order</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Consolidated</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Due Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Created</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {loading ? (
                  <tr><td colSpan={8} className="px-6 py-8 text-center">
                    <div className="flex justify-center"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-600" /></div>
                  </td></tr>
                ) : invoices.length === 0 ? (
                  <tr><td colSpan={8} className="px-6 py-8 text-center">
                    <FileText className="h-10 w-10 text-gray-300 mx-auto mb-2" />
                    <p className="text-gray-500 text-sm">No invoices found</p>
                  </td></tr>
                ) : invoices.map(invoice => {
                  const isOverdue = invoice.status === 'overdue';
                  const daysDiff  = Math.floor((Date.now() - new Date(invoice.dueDate).getTime()) / 86400000);
                  const placedBy  = invoice.orderId?.placedBy;
                  return (
                  <tr key={invoice._id} className="hover:bg-gray-50">
                    <td className="px-6 py-2.5 whitespace-nowrap text-sm font-medium text-gray-900">{invoice.invoiceNumber}</td>
                    <td className="px-6 py-2.5">
                      <p className="text-sm font-semibold text-gray-900">
                        {invoice.customerId?.companyName
                          || invoice.billingAddress?.gstTradeName
                          || invoice.billingAddress?.branchName
                          || '—'}
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {invoice.branchId ? (invoice.branchId.branchName || invoice.branchId.companyName) : 'Headquarters'}
                      </p>
                      {placedBy && (
                        <div className="flex items-center gap-1 mt-0.5">
                          <span className="text-[11px] text-gray-500">{placedBy.firstName} {placedBy.lastName}</span>
                          <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                            placedBy.userType === 'central_admin' ? 'bg-blue-50 text-blue-600' : 'bg-gray-100 text-gray-500'
                          }`}>{placedBy.userType === 'central_admin' ? 'Central Admin' : 'Branch Admin'}</span>
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-2.5 whitespace-nowrap text-sm text-gray-900">{invoice.orderId?.orderNumber || '—'}</td>
                    <td className="px-6 py-2.5 whitespace-nowrap">
                      {invoice.consolidatedInvoice ? (
                        <button
                          onClick={e => { e.stopPropagation(); navigate(`/invoices/${invoice.consolidatedInvoice._id}`); }}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 transition-colors"
                        >
                          <Layers className="w-3 h-3" />
                          {invoice.consolidatedInvoice.invoiceNumber}
                          <ExternalLink className="w-2.5 h-2.5" />
                        </button>
                      ) : (
                        <span className="text-xs text-gray-300">—</span>
                      )}
                    </td>
                    <td className="px-6 py-2.5 whitespace-nowrap text-sm text-gray-900">{formatCurrency(invoice.totals?.grandTotal || invoice.amount || 0)}</td>
                    <td className="px-6 py-2.5 whitespace-nowrap">
                      <p className={`text-sm ${isOverdue ? 'text-red-600 font-medium' : 'text-gray-900'}`}>
                        {new Date(invoice.dueDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </p>
                      {isOverdue && daysDiff > 0
                        ? <span className="inline-block mt-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-red-100 text-red-600">{daysDiff}d overdue</span>
                        : invoice.status === 'sent' && daysDiff < 0
                          ? <span className={`inline-block mt-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                              Math.abs(daysDiff) <= 7 ? 'bg-amber-100 text-amber-600' : 'bg-green-50 text-green-600'
                            }`}>in {Math.abs(daysDiff)}d</span>
                          : null
                      }
                    </td>
                    <td className="px-6 py-2.5 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${STATUS_COLOR[invoice.status] || 'bg-gray-100 text-gray-800'}`}>
                        {invoice.status}
                      </span>
                    </td>
                    <td className="px-6 py-2.5 whitespace-nowrap text-sm text-gray-500">{formatDateTime(invoice.createdAt)}</td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {pages > 1 && (
            <div className="px-6 py-3 border-t border-gray-200 flex items-center justify-between">
              <div className="text-sm text-gray-700">Showing {((page - 1) * 10) + 1}–{Math.min(page * 10, total)} of {total}</div>
              <div className="flex gap-2">
                <button onClick={() => setPage(page - 1)} disabled={page === 1} className="btn-secondary disabled:opacity-50">Previous</button>
                <button onClick={() => setPage(page + 1)} disabled={page === pages} className="btn-secondary disabled:opacity-50">Next</button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── CONSOLIDATED INVOICES SECTION ── */}
      {section === 'consolidated' && (
        <>
          {conLoading ? (
            <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" /></div>
          ) : consolidated.length === 0 ? (
            <div className="card p-12 flex flex-col items-center text-center">
              <Layers className="h-12 w-12 text-gray-300 mb-3" />
              <p className="text-gray-900 font-semibold">No consolidated invoices found</p>
              <p className="text-gray-500 text-sm mt-1">Try adjusting your filters.</p>
            </div>
          ) : (
            <div className="card divide-y divide-gray-100">
              {consolidated.map(inv => {
                const isOverdue  = inv.status === 'overdue';
                const daysDiff   = Math.floor((Date.now() - new Date(inv.dueDate).getTime()) / 86400000);
                const start      = inv.billingPeriod?.startDate ? new Date(inv.billingPeriod.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
                const gstin      = inv.billingAddress?.gstin || '—';
                const tradeName  = inv.billingAddress?.gstTradeName || '—';
                const location   = [inv.billingAddress?.city, inv.billingAddress?.state].filter(Boolean).join(', ') || '—';
                const dueStr     = new Date(inv.dueDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
                const parentName = inv.customerId?.companyName || '';
                const branchName = inv.branchId ? (inv.branchId.branchName || inv.branchId.companyName) : 'Headquarters';
                return (
                  <div key={inv._id} onClick={() => navigate(`/invoices/${inv._id}`)} className="flex gap-4 px-6 py-5 hover:bg-gray-50 cursor-pointer group">
                    <div className="w-9 h-9 rounded-lg bg-amber-50 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Layers className="w-4 h-4 text-amber-600" />
                    </div>
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex items-start justify-between gap-4">
                        <div className="space-y-0.5 min-w-0">
                          <p className="text-base font-bold text-gray-900 leading-none">{inv.invoiceNumber}</p>
                          <p className="text-sm text-gray-600">{parentName ? `${parentName} — ` : ''}{branchName}</p>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <p className="text-base font-bold text-gray-900">{formatCurrency(inv.amount || 0)}</p>
                          <span className={`inline-flex px-2 py-0.5 text-[11px] font-semibold rounded-full mt-1 ${STATUS_COLOR[inv.status] || 'bg-gray-100 text-gray-800'}`}>
                            {inv.status}
                          </span>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                        {/* Due date + tag */}
                        <span className={`text-[11px] font-medium ${isOverdue ? 'text-red-600' : 'text-gray-500'}`}>Due {dueStr}</span>
                        {isOverdue && daysDiff > 0
                          ? <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-red-100 text-red-600">{daysDiff}d overdue</span>
                          : inv.status === 'sent' && daysDiff < 0
                            ? <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                                Math.abs(daysDiff) <= 7 ? 'bg-amber-100 text-amber-600' : 'bg-green-50 text-green-600'
                              }`}>in {Math.abs(daysDiff)}d</span>
                            : null
                        }
                        <span className="text-gray-200 text-[11px]">|</span>
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-violet-50 text-violet-700 border border-violet-200">{inv.paymentTerms}</span>
                        <span className="text-[11px] text-gray-500"><span className="text-gray-400 mr-1">GSTIN</span><span className="font-mono font-semibold text-gray-700 tracking-wide">{gstin}</span></span>
                        <span className="text-[11px] text-gray-400">{tradeName}</span>
                        <span className="text-[11px] text-gray-400">{location}</span>
                        <span className="text-gray-200 text-[11px]">|</span>
                        <span className="text-[11px] text-gray-500">{start} → <span className="font-medium text-gray-700">{dueStr}</span></span>
                        <span className="text-gray-200 text-[11px]">|</span>
                        <span className="text-[11px] font-semibold text-gray-600">{inv.orderIds?.length || 0} order{(inv.orderIds?.length || 0) !== 1 ? 's' : ''}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
              {conPages > 1 && (
                <div className="px-6 py-3 border-t border-gray-200 flex items-center justify-between">
                  <div className="text-sm text-gray-700">Showing {((conPage - 1) * 10) + 1}–{Math.min(conPage * 10, conTotal)} of {conTotal}</div>
                  <div className="flex gap-2">
                    <button onClick={() => setConPage(conPage - 1)} disabled={conPage === 1} className="btn-secondary disabled:opacity-50">Previous</button>
                    <button onClick={() => setConPage(conPage + 1)} disabled={conPage === conPages} className="btn-secondary disabled:opacity-50">Next</button>
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
