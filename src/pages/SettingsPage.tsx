import {
  Building2,
  Cpu,
  Globe,
  Plug,
  RotateCcw,
  Save,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { BusinessPolicies } from '../types/vynera';
import { OperatorSession } from '../utils/session';

interface SettingsPageProps {
  policies: BusinessPolicies;
  systemInfo: {
    geminiConfigured: boolean;
    superlinkedServerConnected: boolean;
    semanticEngineMode: string;
  };
  session: OperatorSession;
  onSavePolicies: (patch: Partial<BusinessPolicies>) => Promise<void>;
  onResetWorkspace: () => Promise<void>;
}

type SettingsSection =
  | 'profile'
  | 'language'
  | 'rules'
  | 'ai'
  | 'integrations'
  | 'users';

export function SettingsPage({
  policies,
  systemInfo,
  session,
  onSavePolicies,
  onResetWorkspace,
}: SettingsPageProps) {
  const [activeTab, setActiveTab] = useState<SettingsSection>('rules');
  const [form, setForm] = useState<BusinessPolicies>(policies);
  const [saving, setSaving] = useState(false);

  // Local Business Profile & Language preferences
  const [businessName, setBusinessName] = useState(session.company || 'Vynera Demo Wholesale');
  const [defaultCity, setDefaultCity] = useState('Jaipur, Rajasthan');
  const [defaultReplyLang, setDefaultReplyLang] = useState<'auto' | 'Hindi' | 'English'>('auto');

  useEffect(() => {
    setForm(policies);
  }, [policies]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSavePolicies(form);
    } finally {
      setSaving(false);
    }
  };

  const tabs: Array<{ id: SettingsSection; label: string; Icon: typeof ShieldCheck }> = [
    { id: 'rules', label: 'Business Rules', Icon: ShieldCheck },
    { id: 'ai', label: 'AI Configuration', Icon: Cpu },
    { id: 'integrations', label: 'Integrations', Icon: Plug },
    { id: 'profile', label: 'Business Profile', Icon: Building2 },
    { id: 'language', label: 'Language', Icon: Globe },
    { id: 'users', label: 'Users & Reset', Icon: Users },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start max-w-6xl">
      {/* Left Modular Navigation */}
      <aside className="lg:col-span-3 vynera-surface rounded-2xl p-3 space-y-1">
        {tabs.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-colors ${
              activeTab === id
                ? 'bg-[#c4f000] text-[#050a08] font-semibold'
                : 'text-[#9a958a] hover:text-[#f5f0e6] hover:bg-[rgba(245,240,230,0.04)]'
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span>{label}</span>
          </button>
        ))}
      </aside>

      {/* Right Content Panel */}
      <form
        onSubmit={handleSave}
        className="lg:col-span-9 vynera-surface-elevated rounded-2xl p-6 space-y-6"
      >
        {activeTab === 'rules' && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#f5f0e6]">
                Deterministic Business Rules
              </h2>
              <p className="text-xs text-[#9a958a] mt-0.5">
                Applied automatically to every new workflow and clarification re-evaluation.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <label className="flex items-center justify-between gap-3 p-4 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.08)] cursor-pointer">
                <div>
                  <div className="text-xs font-semibold text-[#f5f0e6]">Enforce Credit Limits</div>
                  <div className="text-[11px] text-[#8a9a7a]">
                    Hold orders exceeding buyer credit ceiling
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={form.enforceCreditLimit}
                  onChange={(e) => setForm({ ...form, enforceCreditLimit: e.target.checked })}
                  className="w-4 h-4 accent-[#c4f000]"
                />
              </label>

              <label className="flex items-center justify-between gap-3 p-4 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.08)] cursor-pointer">
                <div>
                  <div className="text-xs font-semibold text-[#f5f0e6]">
                    Allow Partial Stock Approval
                  </div>
                  <div className="text-[11px] text-[#8a9a7a]">
                    Recommend partial dispatch when stock is low
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={form.allowPartialStockApproval}
                  onChange={(e) =>
                    setForm({ ...form, allowPartialStockApproval: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#c4f000]"
                />
              </label>

              <label className="flex items-center justify-between gap-3 p-4 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.08)] cursor-pointer">
                <div>
                  <div className="text-xs font-semibold text-[#f5f0e6]">Enforce Wholesale MOQ</div>
                  <div className="text-[11px] text-[#8a9a7a]">
                    Flag orders below SKU minimum quantity
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={form.enforceMoq}
                  onChange={(e) => setForm({ ...form, enforceMoq: e.target.checked })}
                  className="w-4 h-4 accent-[#c4f000]"
                />
              </label>

              <div className="p-4 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.08)]">
                <label className="block text-xs text-[#8a9a7a] mb-1.5">
                  Max Allowed Overdue Days
                </label>
                <input
                  type="number"
                  value={form.maxOverdueDaysAllowed}
                  onChange={(e) =>
                    setForm({ ...form, maxOverdueDaysAllowed: Number(e.target.value) || 0 })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#0d1410] border border-[rgba(245,240,230,0.09)] text-sm font-mono text-[#f5f0e6]"
                />
              </div>

              <div className="sm:col-span-2 p-4 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.08)]">
                <label className="block text-xs text-[#8a9a7a] mb-1.5">
                  Human Approval Monetary Gate (INR)
                </label>
                <input
                  type="number"
                  value={form.autoRequireHumanApprovalAboveInr}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      autoRequireHumanApprovalAboveInr: Number(e.target.value) || 0,
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#0d1410] border border-[rgba(245,240,230,0.09)] text-sm font-mono text-[#f5f0e6]"
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'ai' && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#f5f0e6]">
                AI & Semantic Thresholds
              </h2>
              <p className="text-xs text-[#9a958a] mt-0.5">
                Tune Superlinked SIE ambiguity guardrails and Gemini extraction confidence.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.08)]">
                <label className="block text-xs text-[#8a9a7a] mb-1.5">
                  Semantic Confidence Threshold (0.10 – 0.95)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.1"
                  max="0.95"
                  value={form.semanticConfidenceThreshold}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      semanticConfidenceThreshold: Number(e.target.value) || 0.56,
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#0d1410] border border-[rgba(245,240,230,0.09)] text-sm font-mono text-[#f5f0e6]"
                />
              </div>

              <div className="p-4 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.08)]">
                <label className="block text-xs text-[#8a9a7a] mb-1.5">
                  Ambiguity Margin Gap (Top-1 vs Top-2)
                </label>
                <input
                  type="number"
                  step="0.005"
                  min="0.01"
                  max="0.3"
                  value={form.ambiguityMarginThreshold}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      ambiguityMarginThreshold: Number(e.target.value) || 0.065,
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#0d1410] border border-[rgba(245,240,230,0.09)] text-sm font-mono text-[#f5f0e6]"
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'integrations' && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#f5f0e6]">
                Connected Engines & Integrations
              </h2>
              <p className="text-xs text-[#9a958a] mt-0.5">
                Honest live status of backend services in this environment.
              </p>
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.08)] space-y-1">
                <div className="text-[11px] font-mono text-[#8a9a7a]">Google Gemini</div>
                <div className="text-sm font-semibold text-[#f5f0e6]">
                  {systemInfo.geminiConfigured ? 'Connected' : 'Not Configured'}
                </div>
                <div className="text-[11px] text-[#9a958a]">
                  {systemInfo.geminiConfigured
                    ? 'Server-side GEMINI_API_KEY active'
                    : 'Set GEMINI_API_KEY in .env'}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.08)] space-y-1">
                <div className="text-[11px] font-mono text-[#8a9a7a]">Superlinked SIE</div>
                <div className="text-sm font-semibold text-[#c4f000]">
                  {systemInfo.superlinkedServerConnected ? 'External FastAPI' : 'Native Multi-Space'}
                </div>
                <div className="text-[11px] text-[#9a958a]">{systemInfo.semanticEngineMode}</div>
              </div>

              <div className="p-4 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.08)] space-y-1">
                <div className="text-[11px] font-mono text-[#8a9a7a]">Supabase DB & Auth</div>
                <div className="text-sm font-semibold text-[#e8a800]">Demo / Local Ledger</div>
                <div className="text-[11px] text-[#9a958a]">
                  Persisting to data/vynera-db.json
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.08)]">
              <label className="block text-xs text-[#8a9a7a] mb-1.5">
                Optional External Superlinked SIE Server URL (Python FastAPI)
              </label>
              <input
                type="url"
                placeholder="http://localhost:8080"
                value={form.superlinkedServerUrl}
                onChange={(e) => setForm({ ...form, superlinkedServerUrl: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#0d1410] border border-[rgba(245,240,230,0.09)] text-sm font-mono text-[#f5f0e6]"
              />
            </div>
          </div>
        )}

        {activeTab === 'profile' && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#f5f0e6]">
                Business Profile & Delivery Zones
              </h2>
              <p className="text-xs text-[#9a958a] mt-0.5">
                Workspace identity and active B2B dispatch regions.
              </p>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-[#8a9a7a] mb-1.5">Business Name</label>
                <input
                  type="text"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.09)] text-sm text-[#f5f0e6]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#8a9a7a] mb-1.5">Primary Hub</label>
                <input
                  type="text"
                  value={defaultCity}
                  onChange={(e) => setDefaultCity(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.09)] text-sm text-[#f5f0e6]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-[#8a9a7a] mb-1.5">
                  Active Delivery Zones (comma separated)
                </label>
                <input
                  type="text"
                  value={form.activeDeliveryZones.join(', ')}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      activeDeliveryZones: e.target.value
                        .split(',')
                        .map((z) => z.trim())
                        .filter(Boolean),
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.09)] text-sm text-[#f5f0e6]"
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'language' && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#f5f0e6]">
                Language & Reply Preferences
              </h2>
              <p className="text-xs text-[#9a958a] mt-0.5">
                Configure how Vynera drafts bilingual customer confirmations.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.08)] space-y-2">
              <label className="block text-xs text-[#8a9a7a]">Default Outbound Reply Mode</label>
              <select
                value={defaultReplyLang}
                onChange={(e) =>
                  setDefaultReplyLang(e.target.value as 'auto' | 'Hindi' | 'English')
                }
                className="w-full px-3 py-2 rounded-lg bg-[#0d1410] border border-[rgba(245,240,230,0.09)] text-sm text-[#f5f0e6]"
              >
                <option value="auto">Match Customer Preferred Language (Auto)</option>
                <option value="Hindi">Always Draft in Hindi / Hinglish</option>
                <option value="English">Always Draft in English</option>
              </select>
            </div>
          </div>
        )}

        {activeTab === 'users' && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#f5f0e6]">
                Operators & Workspace Reset
              </h2>
              <p className="text-xs text-[#9a958a] mt-0.5">
                Active operator session and demo database reset controls.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.08)] flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-semibold text-[#f5f0e6]">{session.name}</div>
                <div className="text-xs text-[#8a9a7a]">
                  {session.role} · {session.email} ({session.mode})
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-[#c4f000]/12 border border-[#c4f000]/30 text-[11px] font-mono text-[#c4f000]">
                Active
              </span>
            </div>

            <div className="p-4 rounded-xl bg-[#c44400]/10 border border-[#c44400]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-xs font-semibold text-[#f5f0e6]">Reset Demo Workspace</div>
                <div className="text-[11px] text-[#d4cfcc]">
                  Restores customers, SKUs, and workflows back to the initial Indian MSME seed.
                </div>
              </div>
              <button
                type="button"
                onClick={onResetWorkspace}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-[#c44400] hover:bg-[#e86400] text-[#f5f0e6] shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Seed Data</span>
              </button>
            </div>
          </div>
        )}

        <div className="flex justify-end pt-4 border-t border-[rgba(245,240,230,0.08)]">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold bg-[#c4f000] hover:bg-[#b2dc00] text-[#050a08] disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving...' : 'Save Configuration'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
