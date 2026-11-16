import { useState, useEffect, useCallback } from 'react'
import { Users, UserCheck, ShieldCheck, Link2, RefreshCw, Mail, Phone, Globe, ExternalLink } from 'lucide-react'
import {
  zohoBooksApi, type ZohoContact, type ContactStats,
  fmtDate, fmtDateTime, fmtCurrency, primaryContact, expandStateCode,
} from '@/services/zohoBooksService'
import {
  PageHeader, SyncButton, SummaryCard, FilterBar, SearchInput, FilterSelect,
  DataTable, Th, Td, SkeletonRows, EmptyState, PaginationBar,
  StatusBadge, MappingBadge, GstBadge, CopyButton, RelativeTime,
  Drawer, DetailSection, DetailRow, AddressCard,
  ImportResultDialog, Toast,
} from '@/components/zoho/ZohoShared'

const COLS = 9

export default function ZohoClientMasterPage() {
  const [contacts, setContacts] = useState<ZohoContact[]>([])
  const [stats, setStats] = useState<ContactStats | null>(null)
  const [total, setTotal] = useState(0)
  const [pages, setPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [gstFilter, setGstFilter] = useState('')
  const [selected, setSelected] = useState<ZohoContact | null>(null)
  const [importResult, setImportResult] = useState<any>(null)
  const [showImportResult, setShowImportResult] = useState(false)
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null)

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 350)
    return () => clearTimeout(t)
  }, [search])

  const loadStats = useCallback(async () => {
    try {
      const res = await zohoBooksApi.getClientStats()
      setStats(res.data.data)
    } catch { /* silent */ }
  }, [])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await zohoBooksApi.getClients({
        page, limit: 20,
        search: debouncedSearch || undefined,
        status: statusFilter || undefined,
        gstTreatment: gstFilter || undefined,
      })
      setContacts(res.data.data)
      setTotal(res.data.pagination.total)
      setPages(res.data.pagination.pages)
    } catch { setContacts([]) }
    finally { setLoading(false) }
  }, [page, debouncedSearch, statusFilter, gstFilter])

  useEffect(() => { load(); loadStats() }, [load, loadStats])
  useEffect(() => { setPage(1) }, [debouncedSearch, statusFilter, gstFilter])

  const handleSync = async () => {
    setSyncing(true)
    try {
      const res = await zohoBooksApi.syncClients()
      setImportResult(res.data.data)
      setShowImportResult(true)
      load(); loadStats()
    } catch (err: any) {
      setToast({ message: err.response?.data?.error || 'Sync failed.', type: 'error' })
    } finally { setSyncing(false) }
  }

  const pc = selected ? primaryContact(selected) : null

  return (
    <div className="space-y-5">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      <ImportResultDialog open={showImportResult} onClose={() => setShowImportResult(false)} result={importResult} dataType="Clients" />

      <PageHeader
        title="Client Master"
        description="Customers imported from Zoho Books. Read-only — edit records in Zoho Books directly."
        connectionStatus="connected"
        action={<SyncButton onClick={handleSync} loading={syncing} label="Import from Zoho Books" />}
      />

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <SummaryCard label="Total Clients" value={stats?.total} icon={Users} color="text-gray-700" />
        <SummaryCard label="Active" value={stats?.active} icon={UserCheck} color="text-emerald-600" />
        <SummaryCard label="GST Registered" value={stats?.gstRegistered} icon={ShieldCheck} color="text-violet-600" />
        <SummaryCard label="Unmapped" value={stats?.unmapped} icon={Link2} color="text-amber-600"
          sub={stats ? `${stats.mapped} mapped` : undefined} />
      </div>

      {/* Filters */}
      <FilterBar count={total} loading={loading}>
        <SearchInput
          value={search} onChange={setSearch}
          placeholder="Search name, company, email, GSTIN, phone…"
          className="flex-1 min-w-[220px]"
        />
        <FilterSelect value={statusFilter} onChange={setStatusFilter} className="w-36">
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </FilterSelect>
        <FilterSelect value={gstFilter} onChange={setGstFilter} className="w-48">
          <option value="">All GST Types</option>
          <option value="business_gst">GST Registered</option>
          <option value="business_registered_composition">Composition</option>
          <option value="business_none">Unregistered</option>
          <option value="consumer">Consumer</option>
          <option value="overseas">Overseas</option>
          <option value="sez">SEZ</option>
        </FilterSelect>
      </FilterBar>

      {/* Table */}
      <DataTable>
        <thead>
          <tr>
            <Th>Client Name</Th>
            <Th>Contact</Th>
            <Th>GSTIN</Th>
            <Th>GST Treatment</Th>
            <Th>Place of Supply</Th>
            <Th>Payment Terms</Th>
            <Th right>Outstanding</Th>
            <Th>Status</Th>
            <Th>Mapping</Th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50">
          {loading && <SkeletonRows cols={COLS} />}
          {!loading && contacts.length === 0 && (
            <EmptyState cols={COLS} icon={Users} message="No clients found. Run an import to fetch from Zoho Books." />
          )}
          {!loading && contacts.map(c => (
            <tr
              key={c._id}
              className="hover:bg-gray-50/80 cursor-pointer transition-colors"
              onClick={() => setSelected(c)}
            >
              <Td>
                <div>
                  <p className="font-medium text-gray-900 truncate max-w-[180px]">{c.contactName || '—'}</p>
                  {c.companyName && c.companyName !== c.contactName && (
                    <p className="text-xs text-gray-400 truncate max-w-[180px]">{c.companyName}</p>
                  )}
                </div>
              </Td>
              <Td>
                <div className="space-y-0.5">
                  {c.email && (
                    <a href={`mailto:${c.email}`} onClick={e => e.stopPropagation()}
                      className="flex items-center gap-1 text-xs text-primary-600 hover:underline truncate max-w-[160px]">
                      <Mail className="h-3 w-3 flex-shrink-0" />{c.email}
                    </a>
                  )}
                  {(c.phone || c.mobile) && (
                    <a href={`tel:${c.phone || c.mobile}`} onClick={e => e.stopPropagation()}
                      className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700">
                      <Phone className="h-3 w-3 flex-shrink-0" />{c.phone || c.mobile}
                    </a>
                  )}
                  {!c.email && !c.phone && !c.mobile && <span className="text-gray-300 text-xs">—</span>}
                </div>
              </Td>
              <Td>
                {c.gstNo ? (
                  <div className="flex items-center gap-1">
                    <span className="font-mono text-xs text-gray-700">{c.gstNo}</span>
                    <CopyButton value={c.gstNo} />
                  </div>
                ) : <span className="text-gray-300 text-xs">—</span>}
              </Td>
              <Td><GstBadge gstTreatment={c.gstTreatment} /></Td>
              <Td>
                {c.placeOfContact ? (
                  <span className="text-xs text-gray-700" title={expandStateCode(c.placeOfContact)}>
                    {expandStateCode(c.placeOfContact)}
                  </span>
                ) : <span className="text-gray-300 text-xs">—</span>}
              </Td>
              <Td>
                <span className="text-xs text-gray-600">{c.paymentTermsLabel || '—'}</span>
              </Td>
              <Td className="text-right">
                <span className="text-sm font-medium text-gray-800">
                  {fmtCurrency(c.outstandingAmount, c.currencyCode || 'INR')}
                </span>
              </Td>
              <Td><StatusBadge status={c.status} /></Td>
              <Td><MappingBadge mapped={!!c.isMapped} /></Td>
            </tr>
          ))}
        </tbody>
      </DataTable>
      <PaginationBar page={page} pages={pages} total={total} limit={20} onPage={setPage} />

      {/* Detail drawer */}
      <Drawer
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected?.contactName || selected?.companyName || 'Client Details'}
        subtitle={`Zoho Contact ID: ${selected?.zohoContactId || ''}`}
        width="max-w-2xl"
      >
        {selected && (
          <>
            <DetailSection title="Basic Information">
              <DetailRow label="Display Name" value={selected.contactName} />
              <DetailRow label="Company Name" value={selected.companyName} />
              <DetailRow label="Contact Number" value={selected.contactNumber} />
              <DetailRow label="Customer Sub-type" value={selected.customerSubType} />
              {pc && (
                <>
                  <DetailRow label="Primary Contact" value={[pc.salutation, pc.firstName, pc.lastName].filter(Boolean).join(' ')} />
                  {pc.designation && <DetailRow label="Designation" value={pc.designation} />}
                </>
              )}
              <DetailRow label="Email" value={selected.email} link={selected.email ? `mailto:${selected.email}` : undefined} />
              <DetailRow label="Phone" value={selected.phone} link={selected.phone ? `tel:${selected.phone}` : undefined} />
              <DetailRow label="Mobile" value={selected.mobile} link={selected.mobile ? `tel:${selected.mobile}` : undefined} />
              <DetailRow label="Website" value={selected.website} link={selected.website || undefined} />
            </DetailSection>

            {selected.contactPersons?.length > 0 && (
              <DetailSection title="Contact Persons">
                {selected.contactPersons.map((p, i) => (
                  <div key={i} className="py-2.5 flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-800">
                        {[p.salutation, p.firstName, p.lastName].filter(Boolean).join(' ') || 'Unnamed'}
                        {p.isPrimaryContact && <span className="ml-2 text-xs text-primary-600 font-medium">Primary</span>}
                      </p>
                      {p.designation && <p className="text-xs text-gray-500">{p.designation}</p>}
                      <div className="flex flex-wrap gap-3 mt-0.5">
                        {p.email && <a href={`mailto:${p.email}`} className="text-xs text-primary-600 hover:underline flex items-center gap-1"><Mail className="h-3 w-3" />{p.email}</a>}
                        {p.phone && <a href={`tel:${p.phone}`} className="text-xs text-gray-500 flex items-center gap-1"><Phone className="h-3 w-3" />{p.phone}</a>}
                        {p.mobile && <a href={`tel:${p.mobile}`} className="text-xs text-gray-500 flex items-center gap-1"><Phone className="h-3 w-3" />{p.mobile}</a>}
                      </div>
                    </div>
                  </div>
                ))}
              </DetailSection>
            )}

            <div className="grid grid-cols-2 gap-3">
              <AddressCard label="Billing Address" address={selected.billingAddress} />
              <AddressCard label="Shipping Address" address={selected.shippingAddress} />
            </div>

            <DetailSection title="GST & Tax Information">
              <DetailRow label="GST Treatment" value={<GstBadge gstTreatment={selected.gstTreatment} />} />
              <DetailRow label="GSTIN" value={selected.gstNo} mono copyable />
              <DetailRow label="Tax Treatment" value={selected.taxTreatment} />
              <DetailRow label="Place of Supply" value={selected.placeOfContact ? `${expandStateCode(selected.placeOfContact)} (${selected.placeOfContact})` : null} />
            </DetailSection>

            <DetailSection title="Financial Information">
              <DetailRow label="Currency" value={selected.currencyCode} />
              <DetailRow label="Payment Terms" value={selected.paymentTermsLabel || (selected.paymentTerms != null ? `${selected.paymentTerms} days` : null)} />
              <DetailRow label="Credit Limit" value={selected.creditLimit ? fmtCurrency(selected.creditLimit, selected.currencyCode || 'INR') : null} />
              <DetailRow label="Outstanding Receivables" value={fmtCurrency(selected.outstandingAmount, selected.currencyCode || 'INR')} />
            </DetailSection>

            <DetailSection title="Zoho Information">
              <DetailRow label="Zoho Contact ID" value={selected.zohoContactId} mono copyable />
              <DetailRow label="Organization ID" value={(selected as any).organizationId} mono />
              <DetailRow label="Contact Type" value={selected.contactType} />
              <DetailRow label="Status" value={<StatusBadge status={selected.status} />} />
              <DetailRow label="Created in Zoho" value={fmtDate(selected.zohoCreatedTime)} />
              <DetailRow label="Last Modified in Zoho" value={fmtDate(selected.zohoLastModifiedTime)} />
              <DetailRow label="Last Imported" value={fmtDateTime(selected.lastSyncedAt)} />
            </DetailSection>

            <DetailSection title="TradeNXT Integration">
              <DetailRow label="Mapping Status" value={<MappingBadge mapped={!!selected.isMapped} />} />
              {!selected.isMapped && (
                <div className="py-2">
                  <a href="/zoho/client-mapping" className="inline-flex items-center gap-1.5 text-xs text-primary-600 hover:underline font-medium">
                    <ExternalLink className="h-3 w-3" /> Go to Client Mapping to link this contact
                  </a>
                </div>
              )}
            </DetailSection>
          </>
        )}
      </Drawer>
    </div>
  )
}
