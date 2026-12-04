import { RotateCcw, Save } from 'lucide-react';
import { useEffect, useState } from 'react';
import { BusinessPolicies } from '../types/vynera';

interface SettingsPageProps {
  policies: BusinessPolicies;
  systemInfo: {
    geminiConfigured: boolean;
    superlinkedServerConnected: boolean;
    semanticEngineMode: string;
  };
  onSavePolicies: (patch: Partial<BusinessPolicies>) => Promise<void>;
  onResetWorkspace: () => Promise<void>;
}

export function SettingsPage({
  policies,
  systemInfo,
  onSavePolicies,
  onResetWorkspace,
}: SettingsPageProps) {
  const [form, setForm] = useState<BusinessPolicies>(policies);
  const [saving, setSaving] = useState(false);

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

  return (
    <div className="max-w-4xl space-y-6">
      {/* Runtime Intelligence Summary */}
      <section className="rounded-xl bg-[#0B101E] border border-white/[0.08] p-6 space-y-3">
        <h2 className="font-display text-lg font-semibold text-white">
          Runtime Engines & Integration Status
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
          <div className="p-3.5 rounded-lg bg-[#060913] border border-white/[0.06]">
            <div className="text-xs text-slate-400">Multimodal AI Extraction</div>
            <div className="mt-1 text-sm font-medium text-white">
              {systemInfo.geminiConfigured ? 'Connected (Server-Side)' : 'Unavailable'}
            </div>
          </div>
          <div className="p-3.5 rounded-lg bg-[#060913] border border-white/[0.06]">
            <div className="text-xs text-slate-400">Active Semantic Engine</div>
            <div className="mt-1 text-sm font-medium text-cyan-300">
              {systemInfo.semanticEngineMode}
            </div>
          </div>
          <div className="p-3.5 rounded-lg bg-[#060913] border border-white/[0.06]">
            <div className="text-xs text-slate-400">External Superlinked SIE</div>
            <div className="mt-1 text-sm font-medium text-slate-200">
              {systemInfo.superlinkedServerConnected ? 'Connected' : 'Local Multi-Space Active'}
            </div>
          </div>
        </div>
      </section>

      {/* Policy Form */}
      <form
        onSubmit={handleSave}
        className="rounded-xl bg-[#0B101E] border border-white/[0.08] p-6 space-y-6"
      >
        <div>
          <h3 className="font-display text-base font-semibold text-white">
            Business Rules & Guardrail Thresholds
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Changes take effect immediately on all newly processed workflows and clarifications.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex items-center justify-between gap-3 p-3.5 rounded-lg bg-[#060913] border border-white/[0.06] cursor-pointer">
            <div>
              <div className="text-sm font-medium text-white">Enforce Credit Limits</div>
              <div className="text-xs text-slate-400">Hold orders exceeding buyer credit ceiling</div>
            </div>
            <input
              type="checkbox"
              checked={form.enforceCreditLimit}
              onChange={(e) => setForm({ ...form, enforceCreditLimit: e.target.checked })}
              className="w-4 h-4 accent-violet-500"
            />
          </label>

          <label className="flex items-center justify-between gap-3 p-3.5 rounded-lg bg-[#060913] border border-white/[0.06] cursor-pointer">
            <div>
              <div className="text-sm font-medium text-white">Allow Partial Stock Approval</div>
              <div className="text-xs text-slate-400">Recommend partial dispatch when stock is low</div>
            </div>
            <input
              type="checkbox"
              checked={form.allowPartialStockApproval}
              onChange={(e) => setForm({ ...form, allowPartialStockApproval: e.target.checked })}
              className="w-4 h-4 accent-violet-500"
            />
          </label>

          <label className="flex items-center justify-between gap-3 p-3.5 rounded-lg bg-[#060913] border border-white/[0.06] cursor-pointer">
            <div>
              <div className="text-sm font-medium text-white">Enforce Wholesale MOQ</div>
              <div className="text-xs text-slate-400">Require clarification below SKU minimum qty</div>
            </div>
            <input
              type="checkbox"
              checked={form.enforceMoq}
              onChange={(e) => setForm({ ...form, enforceMoq: e.target.checked })}
              className="w-4 h-4 accent-violet-500"
            />
          </label>

          <div className="p-3.5 rounded-lg bg-[#060913] border border-white/[0.06]">
            <label className="block text-xs text-slate-400 mb-1">
              Max Allowed Overdue Days
            </label>
            <input
              type="number"
              value={form.maxOverdueDaysAllowed}
              onChange={(e) =>
                setForm({ ...form, maxOverdueDaysAllowed: Number(e.target.value) || 0 })
              }
              className="w-full px-3 py-1.5 rounded bg-[#0B101E] border border-white/[0.08] text-sm font-mono text-white"
            />
          </div>

          <div className="p-3.5 rounded-lg bg-[#060913] border border-white/[0.06]">
            <label className="block text-xs text-slate-400 mb-1">
              Semantic Confidence Threshold (0.1 – 0.95)
            </label>
            <input
              type="number"
              step="0.01"
              min="0.1"
              max="0.95"
              value={form.semanticConfidenceThreshold}
              onChange={(e) =>
                setForm({ ...form, semanticConfidenceThreshold: Number(e.target.value) || 0.56 })
              }
              className="w-full px-3 py-1.5 rounded bg-[#0B101E] border border-white/[0.08] text-sm font-mono text-white"
            />
          </div>

          <div className="p-3.5 rounded-lg bg-[#060913] border border-white/[0.06]">
            <label className="block text-xs text-slate-400 mb-1">
              Ambiguity Margin Gap (Top 1 vs Top 2)
            </label>
            <input
              type="number"
              step="0.005"
              min="0.01"
              max="0.3"
              value={form.ambiguityMarginThreshold}
              onChange={(e) =>
                setForm({ ...form, ambiguityMarginThreshold: Number(e.target.value) || 0.065 })
              }
              className="w-full px-3 py-1.5 rounded bg-[#0B101E] border border-white/[0.08] text-sm font-mono text-white"
            />
          </div>

          <div className="p-3.5 rounded-lg bg-[#060913] border border-white/[0.06]">
            <label className="block text-xs text-slate-400 mb-1">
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
              className="w-full px-3 py-1.5 rounded bg-[#0B101E] border border-white/[0.08] text-sm font-mono text-white"
            />
          </div>

          <div className="p-3.5 rounded-lg bg-[#060913] border border-white/[0.06]">
            <label className="block text-xs text-slate-400 mb-1">
              Optional External Superlinked SIE Server URL
            </label>
            <input
              type="url"
              placeholder="http://localhost:8080"
              value={form.superlinkedServerUrl}
              onChange={(e) => setForm({ ...form, superlinkedServerUrl: e.target.value })}
              className="w-full px-3 py-1.5 rounded bg-[#0B101E] border border-white/[0.08] text-sm font-mono text-white placeholder:text-slate-600"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-white/[0.08]">
          <button
            type="button"
            onClick={onResetWorkspace}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium bg-rose-950/40 hover:bg-rose-900/50 text-rose-200 border border-rose-500/30"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Demo Workspace</span>
          </button>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-medium bg-gradient-to-r from-violet-600 to-cyan-600 text-white disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving...' : 'Save Policies'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
