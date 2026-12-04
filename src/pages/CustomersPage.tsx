import { Plus, X } from 'lucide-react';
import { useState } from 'react';
import { formatInr } from '../components/StatusText';
import { CustomerRecord } from '../types/vynera';

interface CustomersPageProps {
  customers: CustomerRecord[];
  searchQuery: string;
  onAddCustomer: (payload: Partial<CustomerRecord>) => Promise<void>;
}

export function CustomersPage({
  customers,
  searchQuery,
  onAddCustomer,
}: CustomersPageProps) {
  const [showAdd, setShowAdd] = useState(false);
  const [companyName, setCompanyName] = useState('');
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [phone, setPhone] = useState('');
  const [creditLimit, setCreditLimit] = useState('200000');
  const [preferredLanguage, setPreferredLanguage] = useState<'Hindi' | 'English'>('Hindi');
  const [aliases, setAliases] = useState('');

  const filtered = customers.filter((c) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      c.companyName.toLowerCase().includes(q) ||
      c.name.toLowerCase().includes(q) ||
      c.city.toLowerCase().includes(q) ||
      c.aliases.some((a) => a.toLowerCase().includes(q))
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
    setShowAdd(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-white">
            Registered B2B Buyer Accounts ({filtered.length})
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Aliases, GSTIN records, credit ceilings, and overdue payment tracking used by the rules engine.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAdd(!showAdd)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium bg-gradient-to-r from-violet-600 to-cyan-600 text-white whitespace-nowrap"
        >
          {showAdd ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          <span>{showAdd ? 'Cancel' : 'Add Customer'}</span>
        </button>
      </div>

      {showAdd && (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl bg-[#0B101E] border border-violet-500/30 p-5 grid grid-cols-1 md:grid-cols-3 gap-4"
        >
          <input
            required
            placeholder="Company / Shop Name"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            className="px-3.5 py-2 rounded-lg bg-[#060913] border border-white/[0.08] text-sm text-white"
          />
          <input
            required
            placeholder="Primary Contact Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="px-3.5 py-2 rounded-lg bg-[#060913] border border-white/[0.08] text-sm text-white"
          />
          <input
            placeholder="City"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="px-3.5 py-2 rounded-lg bg-[#060913] border border-white/[0.08] text-sm text-white"
          />
          <input
            placeholder="Phone (+91 ...)"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="px-3.5 py-2 rounded-lg bg-[#060913] border border-white/[0.08] text-sm text-white"
          />
          <input
            type="number"
            placeholder="Credit Limit (INR)"
            value={creditLimit}
            onChange={(e) => setCreditLimit(e.target.value)}
            className="px-3.5 py-2 rounded-lg bg-[#060913] border border-white/[0.08] text-sm text-white"
          />
          <select
            value={preferredLanguage}
            onChange={(e) => setPreferredLanguage(e.target.value as 'Hindi' | 'English')}
            className="px-3.5 py-2 rounded-lg bg-[#060913] border border-white/[0.08] text-sm text-white"
          >
            <option value="Hindi">Preferred: Hindi</option>
            <option value="English">Preferred: English</option>
          </select>
          <input
            placeholder="Aliases (comma separated, e.g. Sharma ji, Sharma Store)"
            value={aliases}
            onChange={(e) => setAliases(e.target.value)}
            className="md:col-span-2 px-3.5 py-2 rounded-lg bg-[#060913] border border-white/[0.08] text-sm text-white"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-lg text-xs font-medium bg-violet-600 hover:bg-violet-500 text-white"
          >
            Save Customer
          </button>
        </form>
      )}

      <section className="rounded-xl bg-[#0B101E] border border-white/[0.08] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.08] text-xs text-slate-400">
                <th className="py-3 px-4 font-medium">Buyer & Aliases</th>
                <th className="py-3 px-4 font-medium">Location & Language</th>
                <th className="py-3 px-4 font-medium text-right">Credit Limit</th>
                <th className="py-3 px-4 font-medium text-right">Outstanding</th>
                <th className="py-3 px-4 font-medium text-right">Overdue</th>
                <th className="py-3 px-4 font-medium text-right">Tier & Terms</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-sm">
              {filtered.map((c) => {
                const ratio = Math.min(100, Math.round((c.outstandingBalance / c.creditLimit) * 100));
                return (
                  <tr key={c.id} className="hover:bg-white/[0.02]">
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-white">{c.companyName}</div>
                      <div className="text-xs text-slate-400">
                        {c.name} · {c.phone}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        Aliases: {c.aliases.join(', ')}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-300">
                      <div>{c.city}, {c.state}</div>
                      <div className="text-slate-400 font-mono mt-0.5">{c.gstin} · {c.preferredLanguage}</div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-200 tabular-nums">
                      {formatInr(c.creditLimit)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums">
                      <div className={ratio > 80 ? 'text-rose-400' : 'text-slate-200'}>
                        {formatInr(c.outstandingBalance)}
                      </div>
                      <div className="text-[11px] text-slate-500">{ratio}% used</div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums">
                      <span className={c.overdueDays > 25 ? 'text-rose-400 font-semibold' : 'text-slate-300'}>
                        {c.overdueDays}d
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right text-xs text-slate-300 whitespace-nowrap">
                      <div>{c.tier}</div>
                      <div className="text-slate-500">{c.paymentTerms}</div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
