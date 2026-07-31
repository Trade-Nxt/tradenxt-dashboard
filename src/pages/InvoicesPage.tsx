import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, Download, Layers, ExternalLink, Search, X, CheckCircle2, CreditCard, Lock, ShieldAlert, AlertTriangle } from 'lucide-react';
import { invoiceService } from '@/services/invoiceService';
import { paymentService } from '@/services/paymentService';
import { customersApi } from '@/services/api';
import { formatCurrency, formatDateTime } from '@/lib/utils';
import ProofModal from '@/components/modals/ProofOfPaymentModal';

const STATUS_COLOR: Record<string, string> = {
  paid:      'bg-green-100 text-green-800',
  sent:      'bg-blue-100 text-blue-800',
  overdue:   'bg-red-100 text-red-800',
  cancelled: 'bg-gray-100 text-gray-800',
};

const SECTION_TABS = [
  { key: 'consolidated', label: 'Consolidated Invoices', icon: Layers },
  { key: 'invoices',     label: 'Invoices',              icon: FileText },
  { key: 'vendor',       label: 'Vendor Invoices',       icon: ShieldAlert },
];

const MATCH_STATUS_STYLES: Record<string, string> = {
  matched:        'bg-green-100 text-green-800',
  partial:        'bg-yellow-100 text-yellow-800',
  pending_review: 'bg-orange-100 text-orange-800',
  approved:       'bg-green-100 text-green-800',
  rejected:       'bg-red-100 text-red-800',
  mismatched:     'bg-red-100 text-red-800',
  pending:        'bg-gray-100 text-gray-600',
};

const MATCH_FILTER_TABS = [
  { key: '',               label: 'All' },
  { key: 'pending_review', label: 'Needs Review' },
  { key: 'matched',        label: 'Matched' },
  { key: 'partial',        label: 'Partial' },
  { key: 'approved',       label: 'Approved' },
  { key: 'rejected',       label: 'Rejected' },
];

const SELECT_CLS = 'px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-primary-500 focus:border-primary-500 disabled:bg-gray-50 disabled:text-gray-400';

const STATUS_TABS = [
  { key: '', label: 'All' },
  { key: 'sent', label: 'Sent' },
  { key: 'overdue', label: 'Overdue' },
  { key: 'paid', label: 'Paid' },
  { key: 'cancelled', label: 'Cancelled' },
];

export default function InvoicesPage() {
  const navigate = useNavigate();
  const [section, setSection] = useState<'invoices' | 'consolidated' | 'vendor'>('consolidated');

  // Vendor invoices
  const [vendorInvoices, setVendorInvoices]         = useState<any[]>([]);
  const [vendorLoading, setVendorLoading]           = useState(true);
  const [vendorPage, setVendorPage]                 = useState(1);
  const [vendorTotal, setVendorTotal]               = useState(0);
  const [vendorPages, setVendorPages]               = useState(0);
  const [vendorMatchFilter, setVendorMatchFilter]   = useState('');

  // Filter state — shared across both sections
  const [clients, setClients]   = useState<any[]>([]);
  const [branches, setBranches] = useState<any[]>([]);
  const [filterClient, setFilterClient]   = useState('');
  const [filterBranch, setFilterBranch]   = useState('');
  const [filterStatus, setFilterStatus]   = useState('');
  const [search, setSearch]               = useState('');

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
  const [payments, setPayments]         = useState<Record<string, any>>({});
  const [markingId, setMarkingId]       = useState<string | null>(null);
  const [proofModal, setProofModal]     = useState<{ paymentId: string; invoiceNumber: string; amount?: number } | null>(null);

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
      if (filterStatus) params.status     = filterStatus;
      if (filterClient) params.customerId = filterClient;
      if (filterBranch) params.branchId   = filterBranch;
      if (search)       params.search     = search;
      const r = await invoiceService.getAllInvoices(params);
      setInvoices(r.invoices || []);
      setTotal(r.total || 0);
      setPages(r.totalPages || 0);
    } catch { /* silent */ } finally { setLoading(false); }
  }, [page, filterStatus, filterClient, filterBranch, search]);

  const fetchConsolidated = useCallback(async () => {
    try {
      setConLoading(true);
      const params: any = { page: conPage, limit: 10 };
      if (filterStatus) params.status     = filterStatus;
      if (filterClient) params.customerId = filterClient;
      if (filterBranch) params.branchId   = filterBranch;
      if (search)       params.search     = search;
      const r = await invoiceService.getConsolidatedInvoices(params);
      setConsolidated(r.invoices || []);
      setConTotal(r.total || 0);
      setConPages(r.totalPages || 0);
      // Fetch payment for each consolidated invoice
      (r.invoices || []).forEach((inv: any) => {
        paymentService.getPaymentByInvoice(inv._id)
          .then((res: any) => setPayments(prev => ({ ...prev, [inv._id]: res.data })))
          .catch(() => setPayments(prev => ({ ...prev, [inv._id]: null })));
      });
    } catch { /* silent */ } finally { setConLoading(false); }
  }, [conPage, filterStatus, filterClient, filterBranch, search]);

  const fetchVendorInvoices = useCallback(async () => {
    try {
      setVendorLoading(true);
      const params: any = { page: vendorPage, limit: 10, isVendorInvoice: true };
      if (vendorMatchFilter) params['threeWayMatchStatus'] = vendorMatchFilter;
      if (search) params.search = search;
      const r = await invoiceService.getAllInvoices(params);
      setVendorInvoices(r.invoices || []);
      setVendorTotal(r.total || 0);
      setVendorPages(r.totalPages || 0);
    } catch { /* silent */ } finally { setVendorLoading(false); }
  }, [vendorPage, vendorMatchFilter, search]);

  useEffect(() => { setPage(1); }, [filterStatus, filterClient, filterBranch, search]);
  useEffect(() => { setConPage(1); }, [filterStatus, filterClient, filterBranch, search]);
  useEffect(() => { setVendorPage(1); }, [vendorMatchFilter, search]);
  useEffect(() => { fetchInvoices(); }, [fetchInvoices]);
  useEffect(() => { fetchConsolidated(); }, [fetchConsolidated]);
  useEffect(() => { fetchVendorInvoices(); }, [fetchVendorInvoices]);

  // Shared filter bar
  const FilterBar = () => (
    <div className="card p-3">
      <div className="flex gap-3">
        {/* Search — 40% */}
        <div className="relative w-[40%]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
          <input
            type="text"
            placeholder="Search invoice / order…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-9 pr-8 py-2 bg-white border border-gray-300 rounded-lg text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
          {search && (
            <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2">
              <X className="w-3.5 h-3.5 text-gray-400 hover:text-gray-600" />
            </button>
          )}
        </div>
        {/* Status pill tabs */}
        <div className="flex items-center gap-1 overflow-x-auto scrollbar-hide bg-gray-50 border border-gray-200 rounded-lg px-2 py-1 flex-1">
          {STATUS_TABS.map(tab => (
            <button
              key={tab.key}
              onClick={() => setFilterStatus(tab.key)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-all flex-shrink-0 ${
                filterStatus === tab.key
                  ? 'bg-primary-600 text-white shadow-sm'
                  : 'text-gray-500 hover:text-gray-800 hover:bg-gray-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        {/* Client */}
        <select value={filterClient} onChange={e => setFilterClient(e.target.value)} className={SELECT_CLS}>
          <option value="">All Clients</option>
          {clients.map(c => <option key={c._id} value={c._id}>{c.companyName}</option>)}
        </select>
        {/* Branch */}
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
        {(filterClient || filterBranch || filterStatus || search) && (
          <button
            onClick={() => { setFilterClient(''); setFilterBranch(''); setFilterStatus(''); setSearch(''); }}
            className="text-sm text-gray-500 hover:text-gray-700 px-3 py-2 rounded-lg hover:bg-gray-100 transition-colors whitespace-nowrap flex-shrink-0"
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
                      {invoice.consolidatedInvoice?.forceClosedDueToSettingChange && (
                        <span className="inline-block mt-1 text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-orange-100 text-orange-700">
                          ⚡ Force Closed
                        </span>
                      )}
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
                        {inv.forceClosedDueToSettingChange && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-orange-100 text-orange-700 border border-orange-200">
                            ⚡ Force Closed · Setting Change
                          </span>
                        )}
                      </div>

                      {/* Pay Now / Mark Paid */}
                      {(() => {
                        const pmt = payments[inv._id];
                        const pmtLoaded = inv._id in payments;
                        if (!pmtLoaded) return null;
                        if (!pmt) return (
                          <div className="mt-2" onClick={e => e.stopPropagation()}>
                            <button disabled className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-gray-100 text-gray-400 cursor-not-allowed border border-gray-200">
                              <CreditCard className="w-3.5 h-3.5" /> Payment Slip Not Yet Generated
                            </button>
                          </div>
                        );
                        if (pmt.status === 'paid') return (
                          <div className="mt-2" onClick={e => e.stopPropagation()}>
                            <button
                              onClick={() => navigate(`/payments/${pmt._id}`)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition-colors"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" /> Payment Completed &middot; View Receipt
                            </button>
                          </div>
                        );
                        return (
                          <div className="mt-2" onClick={e => e.stopPropagation()}>
                            <button
                              onClick={() => setProofModal({ paymentId: pmt._id, invoiceNumber: inv.invoiceNumber, amount: pmt.totalDue })}
                              disabled={markingId === pmt._id}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-green-600 text-black hover:bg-green-700 disabled:opacity-50 transition-colors shadow-sm"
                            >
                              <Lock className="w-3.5 h-3.5" /> Mark as Paid
                            </button>
                          </div>
                        );
                      })()}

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
      {proofModal && (
        <ProofModal
          paymentId={proofModal.paymentId}
          invoiceNumber={proofModal.invoiceNumber}
          amount={proofModal.amount}
          onClose={() => setProofModal(null)}
          onSuccess={(id) => { setProofModal(null); navigate(`/payments/${id}`); }}
        />
      )}

      {/* ── VENDOR INVOICES SECTION ── */}
      {section === 'vendor' && (
        <div className="space-y-4">
          {/* Match status filter */}
          <div className="flex items-center gap-1 bg-gray-50 border border-gray-200 rounded-lg px-2 py-1 w-fit">
            {MATCH_FILTER_TABS.map(tab => (
              <button
                key={tab.key}
                onClick={() => setVendorMatchFilter(tab.key)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-all ${
                  vendorMatchFilter === tab.key
                    ? 'bg-primary-600 text-white shadow-sm'
                    : 'text-gray-500 hover:text-gray-800 hover:bg-gray-200'
                }`}
              >
                {tab.label}
                {tab.key === 'pending_review' && vendorTotal > 0 && vendorMatchFilter !== 'pending_review' && (
                  <span className="ml-1.5 px-1.5 py-0.5 rounded-full bg-orange-500 text-white text-[10px] font-bold">
                    !
                  </span>
                )}
              </button>
            ))}
          </div>

          {vendorLoading ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
            </div>
          ) : vendorInvoices.length === 0 ? (
            <div className="card p-12 flex flex-col items-center text-center">
              <ShieldAlert className="h-12 w-12 text-gray-300 mb-3" />
              <p className="text-gray-900 font-semibold">No vendor invoices found</p>
              <p className="text-gray-500 text-sm mt-1">Vendor invoices will appear here once submitted.</p>
            </div>
          ) : (
            <div className="card divide-y divide-gray-100">
              {vendorInvoices.map(inv => {
                const twm       = inv.threeWayMatch;
                const matchSt   = twm?.status || 'pending';
                const score     = twm?.matchScore ?? null;
                const flagCount = twm?.flags?.length || 0;
                const critCount = twm?.flags?.filter((f: any) => f.severity === 'critical').length || 0;
                return (
                  <div
                    key={inv._id}
                    onClick={() => navigate(`/invoices/${inv._id}`)}
                    className="flex gap-4 px-6 py-4 hover:bg-gray-50 cursor-pointer"
                  >
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 ${
                      matchSt === 'pending_review' ? 'bg-orange-50' : 'bg-violet-50'
                    }`}>
                      {matchSt === 'pending_review'
                        ? <AlertTriangle className="w-4 h-4 text-orange-500" />
                        : <ShieldAlert className="w-4 h-4 text-violet-500" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="text-sm font-bold text-gray-900">{inv.invoiceNumber}</p>
                          <p className="text-xs text-gray-500 mt-0.5">
                            {inv.vendorId?.companyName || inv.vendorOrderId?.vendorOrderNumber || '—'}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          {score !== null && (
                            <span className="text-xs font-semibold text-gray-600">{score}% match</span>
                          )}
                          <span className={`px-2 py-0.5 text-[11px] font-semibold rounded-full ${
                            MATCH_STATUS_STYLES[matchSt] || 'bg-gray-100 text-gray-600'
                          }`}>
                            {matchSt.replace('_', ' ').toUpperCase()}
                          </span>
                        </div>
                      </div>
                      {flagCount > 0 && (
                        <div className="flex items-center gap-2 mt-1.5">
                          {critCount > 0 && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-700 bg-red-50 px-2 py-0.5 rounded-full border border-red-200">
                              <AlertTriangle className="w-3 h-3" />{critCount} critical
                            </span>
                          )}
                          {flagCount - critCount > 0 && (
                            <span className="text-[11px] text-yellow-700 bg-yellow-50 px-2 py-0.5 rounded-full border border-yellow-200">
                              {flagCount - critCount} warning{flagCount - critCount !== 1 ? 's' : ''}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
              {vendorPages > 1 && (
                <div className="px-6 py-3 border-t border-gray-200 flex items-center justify-between">
                  <div className="text-sm text-gray-700">Showing {((vendorPage - 1) * 10) + 1}–{Math.min(vendorPage * 10, vendorTotal)} of {vendorTotal}</div>
                  <div className="flex gap-2">
                    <button onClick={() => setVendorPage(vendorPage - 1)} disabled={vendorPage === 1} className="btn-secondary disabled:opacity-50">Previous</button>
                    <button onClick={() => setVendorPage(vendorPage + 1)} disabled={vendorPage === vendorPages} className="btn-secondary disabled:opacity-50">Next</button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
