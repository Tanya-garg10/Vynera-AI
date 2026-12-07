import {
  Building2,
  CreditCard,
  MapPin,
  Phone,
  Plus,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { useState } from 'react';
import { DecisionText, formatInr } from '../components/StatusText';
import { Drawer, Modal } from '../components/ui/ModalDrawer';
import { CustomerRecord, OrderWorkflowRecord } from '../types/vynera';

interface CustomersPageProps {
  customers: CustomerRecord[];
  workflows: OrderWorkflowRecord[];
  searchQuery: string;
  onAddCustomer: (payload: Partial<CustomerRecord>) => Promise<void>;
  onOpenOrder: (workflowId: string) => void;
}

export function CustomersPage({
  customers,
  workflows,
  searchQuery,
  onAddCustomer,
  onOpenOrder,
}: CustomersPageProps) {
  const [tierFilter, setTierFilter] = useState<'All' | CustomerRecord['tier']>('All');
  const [localSearch, setLocalSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerRecord | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  const [companyName, setCompanyName] = useState('');
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [phone, setPhone] = useState('');
  const [creditLimit, setCreditLimit] = useState('200000');
  const [preferredLanguage, setPreferredLanguage] = useState<'Hindi' | 'English'>('Hindi');
  const [aliases, setAliases] = useState('');

  const combinedQuery = (localSearch || searchQuery).trim().toLowerCase();

  const filtered = customers.filter((c) => {
    if (tierFilter !== 'All' && c.tier !== tierFilter) return false;
    if (!combinedQuery) return true;
    return (
      c.companyName.toLowerCase().includes(combinedQuery) ||
      c.name.toLowerCase().includes(combinedQuery) ||
      c.city.toLowerCase().includes(combinedQuery) ||
      c.gstin.toLowerCase().includes(combinedQuery) ||
      c.aliases.some((a) => a.toLowerCase().includes(combinedQuery))
    );
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onAddCustomer({
      companyName,
      name,
      city,
      phone,
      creditLimit: Number(creditLimit) || 150000,
      preferredLanguage,
      aliases: aliases
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    });
    setCompanyName('');
    setName('');
    setCity('');
    setPhone('');
    setAliases('');
    setShowAddModal(false);
  };

  const getCustomerWorkflows = (customerId: string) =>
    workflows.filter((w) => w.customerMatch.bestMatch?.id === customerId);

  const tierStyle = (tier: CustomerRecord['tier']) => {
    switch (tier) {
      case 'Platinum':
        return 'bg-[#c4f000]/12 text-[#c4f000] border-[#c4f000]/30';
      case 'Gold':
        return 'bg-[#e8a800]/12 text-[#e8a800] border-[#e8a800]/30';
      case 'Watchlist':
        return 'bg-[#c44400]/15 text-[#e86400] border-[#c44400]/35';
      default:
        return 'bg-[rgba(245,240,230,0.06)] text-[#d4cfcc] border-[rgba(245,240,230,0.1)]';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <section className="vynera-surface rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#f5f0e6]">
            Customer Intelligence Profiles ({filtered.length})
          </h2>
          <p className="text-xs text-[#9a958a] mt-0.5">
            Regional aliases, GSTIN records, credit utilization, payment terms, and linked order history.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#8a9a7a] absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="text"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Search buyer, city, alias..."
              className="pl-8 pr-3 py-2 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.09)] text-xs text-[#f5f0e6] placeholder:text-[#6a6560] focus:outline-none focus:border-[#c4f000]/45"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-[#c4f000] hover:bg-[#b2dc00] text-[#050a08] whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Add Customer</span>
          </button>
        </div>
      </section>

      {/* Tier Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {(['All', 'Platinum', 'Gold', 'Standard', 'Watchlist'] as const).map((tier) => (
          <button
            key={tier}
            type="button"
            onClick={() => setTierFilter(tier)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-medium transition-colors ${
              tierFilter === tier
                ? 'bg-[#c4f000] text-[#050a08] font-semibold'
                : 'bg-[#0b120e] text-[#9a958a] border border-[rgba(245,240,230,0.08)] hover:text-[#f5f0e6]'
            }`}
          >
            {tier}
          </button>
        ))}
      </div>

      {/* Customer Profile Cards Grid */}
      {filtered.length === 0 ? (
        <div className="vynera-surface rounded-2xl p-12 text-center space-y-2">
          <p className="text-sm font-medium text-[#f5f0e6]">No customer profiles found</p>
          <p className="text-xs text-[#9a958a]">Try clearing your search or tier filter.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((c) => {
            const ratio = Math.min(100, Math.round((c.outstandingBalance / c.creditLimit) * 100));
            const linkedOrders = getCustomerWorkflows(c.id);
            const isRisk = c.overdueDays > 25 || ratio > 85;

            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedCustomer(c)}
                className="text-left vynera-surface rounded-2xl p-5 hover:border-[#c4f000]/35 transition-all space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-3 w-full">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-display text-lg font-semibold text-[#f5f0e6] truncate">
                        {c.companyName}
                      </div>
                      <div className="text-xs text-[#9a958a] mt-0.5">
                        {c.name} · {c.city}, {c.state}
                      </div>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono border shrink-0 ${tierStyle(
                        c.tier
                      )}`}
                    >
                      {c.tier}
                    </span>
                  </div>

                  {/* Aliases */}
                  <div className="flex flex-wrap gap-1.5">
                    {c.aliases.slice(0, 3).map((alias) => (
                      <span
                        key={alias}
                        className="px-2 py-0.5 rounded-md bg-[#050a08] border border-[rgba(245,240,230,0.07)] text-[11px] text-[#d4cfcc]"
                      >
                        {alias}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Credit & Overdue Metrics */}
                <div className="w-full space-y-2.5 pt-3 border-t border-[rgba(245,240,230,0.07)]">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-[#8a9a7a]">
                      {formatInr(c.outstandingBalance)} / {formatInr(c.creditLimit)}
                    </span>
                    <span className={isRisk ? 'text-[#e86400]' : 'text-[#c4f000]'}>
                      {ratio}% used
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[rgba(245,240,230,0.08)] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        ratio > 85 ? 'bg-[#e86400]' : 'bg-[#c4f000]'
                      }`}
                      style={{ width: `${ratio}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[#8a9a7a] font-mono">
                    <span>{c.paymentTerms}</span>
                    <span className={c.overdueDays > 25 ? 'text-[#e86400] font-semibold' : ''}>
                      Overdue: {c.overdueDays}d · {linkedOrders.length} active wf
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Customer Intelligence Detail Drawer */}
      <Drawer
        open={Boolean(selectedCustomer)}
        onClose={() => setSelectedCustomer(null)}
        title={selectedCustomer?.companyName || ''}
        subtitle={
          selectedCustomer
            ? `${selectedCustomer.name} · ${selectedCustomer.city}, ${selectedCustomer.state}`
            : undefined
        }
      >
        {selectedCustomer && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.08)] space-y-1">
                <div className="flex items-center gap-1.5 text-[11px] text-[#8a9a7a]">
                  <Phone className="w-3.5 h-3.5" />
                  <span>Phone</span>
                </div>
                <div className="text-xs font-mono text-[#f5f0e6]">{selectedCustomer.phone}</div>
              </div>
              <div className="p-3.5 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.08)] space-y-1">
                <div className="flex items-center gap-1.5 text-[11px] text-[#8a9a7a]">
                  <Building2 className="w-3.5 h-3.5" />
                  <span>GSTIN</span>
                </div>
                <div className="text-xs font-mono text-[#f5f0e6]">{selectedCustomer.gstin}</div>
              </div>
              <div className="p-3.5 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.08)] space-y-1">
                <div className="flex items-center gap-1.5 text-[11px] text-[#8a9a7a]">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Language</span>
                </div>
                <div className="text-xs text-[#f5f0e6]">{selectedCustomer.preferredLanguage}</div>
              </div>
              <div className="p-3.5 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.08)] space-y-1">
                <div className="flex items-center gap-1.5 text-[11px] text-[#8a9a7a]">
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>Payment Terms</span>
                </div>
                <div className="text-xs text-[#f5f0e6]">{selectedCustomer.paymentTerms}</div>
              </div>
            </div>

            {selectedCustomer.overdueDays > 25 && (
              <div className="p-3.5 rounded-xl bg-[#c44400]/15 border border-[#c44400]/35 flex items-center gap-2.5 text-xs text-[#f5f0e6]">
                <ShieldAlert className="w-4 h-4 text-[#e86400] shrink-0" />
                <span>
                  Account has invoices overdue by {selectedCustomer.overdueDays} days. New orders require supervisor approval.
                </span>
              </div>
            )}

            <div className="space-y-2">
              <div className="text-xs font-mono uppercase tracking-wider text-[#8a9a7a]">
                Indexed Semantic Aliases
              </div>
              <div className="flex flex-wrap gap-1.5">
                {selectedCustomer.aliases.map((a) => (
                  <span
                    key={a}
                    className="px-2.5 py-1 rounded-lg bg-[#050a08] border border-[rgba(245,240,230,0.08)] text-xs text-[#d4cfcc]"
                  >
                    {a}
                  </span>
                ))}
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-mono uppercase tracking-wider text-[#8a9a7a]">
                Workspace Order History ({getCustomerWorkflows(selectedCustomer.id).length})
              </div>
              {getCustomerWorkflows(selectedCustomer.id).length === 0 ? (
                <div className="p-4 rounded-xl bg-[#050a08] text-xs text-[#9a958a]">
                  No active workflows linked to this account yet. Total historical orders: {selectedCustomer.totalOrders}.
                </div>
              ) : (
                <div className="space-y-2">
                  {getCustomerWorkflows(selectedCustomer.id).map((wf) => (
                    <button
                      key={wf.id}
                      type="button"
                      onClick={() => {
                        setSelectedCustomer(null);
                        onOpenOrder(wf.id);
                      }}
                      className="w-full text-left p-3.5 rounded-xl bg-[#050a08] hover:border-[#c4f000]/35 border border-[rgba(245,240,230,0.08)] flex items-center justify-between gap-2"
                    >
                      <div>
                        <div className="font-mono text-xs text-[#c4f000]">{wf.id}</div>
                        <div className="text-xs text-[#9a958a] mt-0.5">
                          {wf.itemMatches.length} item(s) · {wf.createdAt.slice(0, 10)}
                        </div>
                      </div>
                      <div className="text-right space-y-1">
                        <div className="font-mono text-xs text-[#f5f0e6]">
                          {formatInr(wf.estimatedOrderTotal)}
                        </div>
                        <DecisionText decision={wf.agentDecision} />
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Drawer>

      {/* Add Customer Modal */}
      <Modal
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Add B2B Customer Account"
        subtitle="Indexed immediately for Superlinked semantic matching and credit rules."
      >
        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            required
            placeholder="Company / Shop Name"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.1)] text-sm text-[#f5f0e6]"
          />
          <input
            required
            placeholder="Primary Contact Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.1)] text-sm text-[#f5f0e6]"
          />
          <input
            placeholder="City"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.1)] text-sm text-[#f5f0e6]"
          />
          <input
            placeholder="Phone (+91 ...)"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.1)] text-sm text-[#f5f0e6]"
          />
          <input
            type="number"
            placeholder="Credit Limit (INR)"
            value={creditLimit}
            onChange={(e) => setCreditLimit(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.1)] text-sm text-[#f5f0e6]"
          />
          <select
            value={preferredLanguage}
            onChange={(e) => setPreferredLanguage(e.target.value as 'Hindi' | 'English')}
            className="px-3.5 py-2.5 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.1)] text-sm text-[#f5f0e6]"
          >
            <option value="Hindi">Preferred: Hindi</option>
            <option value="English">Preferred: English</option>
          </select>
          <input
            placeholder="Aliases (comma separated, e.g. Sharma ji, Sharma Store)"
            value={aliases}
            onChange={(e) => setAliases(e.target.value)}
            className="sm:col-span-2 px-3.5 py-2.5 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.1)] text-sm text-[#f5f0e6]"
          />
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowAddModal(false)}
              className="px-4 py-2 rounded-xl text-xs text-[#9a958a] hover:text-[#f5f0e6]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-[#c4f000] text-[#050a08]"
            >
              Save Customer
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
