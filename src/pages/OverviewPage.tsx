import { ArrowRight, Play, ShieldAlert } from 'lucide-react';
import {
  DecisionText,
  formatChannel,
  formatInr,
} from '../components/StatusText';
import { NavPageId } from '../components/Sidebar';
import {
  DemoScenarioSpec,
  OrderWorkflowRecord,
  ProductRecord,
  WorkspaceState,
} from '../types/vynera';

interface OverviewPageProps {
  state: WorkspaceState;
  searchQuery: string;
  onNavigate: (page: NavPageId) => void;
  onSelectWorkflow: (id: string) => void;
  onRunDemoScenario: (scenario: DemoScenarioSpec) => void;
  processingScenarioKey: string | null;
}

export function OverviewPage({
  state,
  searchQuery,
  onNavigate,
  onSelectWorkflow,
  onRunDemoScenario,
  processingScenarioKey,
}: OverviewPageProps) {
  const { workflows, products, customers } = state;

  const filteredWorkflows = workflows.filter((w) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      w.id.toLowerCase().includes(q) ||
      w.sourceLabel.toLowerCase().includes(q) ||
      (w.customerMatch.bestMatch?.companyName.toLowerCase().includes(q) ?? false) ||
      w.extracted.transcriptionOrOcrText.toLowerCase().includes(q)
    );
  });

  const pendingApprovals = workflows.filter((w) => w.approvalStatus === 'Pending Review');
  const clarificationNeeded = workflows.filter((w) => w.agentDecision === 'Needs Clarification');
  const lowStockProducts = products.filter(
    (p) => p.stockAvailable - p.stockReserved <= p.reorderLevel
  );
  const totalPipelineValue = workflows.reduce((acc, w) => acc + w.estimatedOrderTotal, 0);

  return (
    <div className="space-y-8">
      {/* Hero Operations Summary */}
      <section className="rounded-xl bg-gradient-to-br from-[#0E1528] via-[#0B101E] to-[#080C17] border border-white/[0.08] p-6 lg:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="max-w-2xl space-y-2">
            <div className="text-xs font-medium text-cyan-400">
              Vynera Operations Command · {state.systemInfo.semanticEngineMode}
            </div>
            <h2 className="font-display text-2xl lg:text-3xl font-semibold text-white tracking-tight text-balance">
              From Every Conversation to Intelligent Action.
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              Multilingual extraction across WhatsApp Hindi/English texts, voice recordings, handwritten shop slips, and PDF invoices — verified against live inventory, credit limits, and human approval gates.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('inbox')}
              className="px-4 py-2.5 rounded-lg text-xs font-medium bg-gradient-to-r from-violet-600 to-cyan-600 hover:from-violet-500 hover:to-cyan-500 text-white transition-all whitespace-nowrap"
            >
              Open Intelligent Inbox
            </button>
            <button
              type="button"
              onClick={() => onNavigate('approvals')}
              className="px-4 py-2.5 rounded-lg text-xs font-medium bg-white/[0.05] hover:bg-white/[0.09] text-slate-100 border border-white/[0.1] transition-colors whitespace-nowrap"
            >
              Review Approvals ({pendingApprovals.length})
            </button>
          </div>
        </div>

        {/* 4-column KPI strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-8 pt-6 border-t border-white/[0.08]">
          <div>
            <div className="text-xs text-slate-400">Processed Workflows</div>
            <div className="mt-1 font-display text-2xl font-semibold text-white tabular-nums">
              {workflows.length}
            </div>
            <div className="mt-1 text-xs text-slate-400 tabular-nums">
              {formatInr(totalPipelineValue)} pipeline value
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-400">Pending Human Approval</div>
            <div className="mt-1 font-display text-2xl font-semibold text-amber-300 tabular-nums">
              {pendingApprovals.length}
            </div>
            <div className="mt-1 text-xs text-slate-400">
              Monetary commitments gated
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-400">Clarifications Open</div>
            <div className="mt-1 font-display text-2xl font-semibold text-violet-300 tabular-nums">
              {clarificationNeeded.length}
            </div>
            <div className="mt-1 text-xs text-slate-400">
              Ambiguity guardrails active
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-400">Low-Stock Alerts</div>
            <div className="mt-1 font-display text-2xl font-semibold text-rose-400 tabular-nums">
              {lowStockProducts.length}
            </div>
            <div className="mt-1 text-xs text-slate-400 tabular-nums">
              Across {products.length} active SKUs · {customers.length} accounts
            </div>
          </div>
        </div>
      </section>

      {/* One-Click Hackathon Demo Scenarios */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-lg font-semibold text-white">
              Live End-to-End Demo Scenarios
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Run any scenario through live Gemini multimodal extraction, semantic entity matching, business rules, and reply drafting.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('inbox')}
            className="text-xs font-medium text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-1 whitespace-nowrap"
          >
            <span>Custom Input</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4">
          {state.demoScenarios.map((scenario) => {
            const isRunning = processingScenarioKey === scenario.key;
            return (
              <div
                key={scenario.key}
                className="flex flex-col justify-between rounded-xl bg-[#0B101E] border border-white/[0.08] p-4 hover:border-violet-500/40 transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="text-xs text-cyan-400 font-medium">
                    {formatChannel(scenario.channel)} · {scenario.language}
                  </div>
                  <div className="font-display text-sm font-semibold text-white leading-snug">
                    {scenario.title}
                  </div>
                  {scenario.mediaUrl && (
                    <div className="rounded-lg overflow-hidden border border-white/[0.08] h-24 bg-slate-900">
                      <img
                        src={scenario.mediaUrl}
                        alt={scenario.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <p className="text-xs text-slate-400 line-clamp-3 leading-relaxed">
                    {scenario.previewText}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={Boolean(processingScenarioKey)}
                  onClick={() => onRunDemoScenario(scenario)}
                  className="mt-4 w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium bg-white/[0.06] hover:bg-violet-600 text-slate-100 hover:text-white border border-white/[0.08] disabled:opacity-50 transition-colors whitespace-nowrap"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>{isRunning ? 'Processing...' : 'Run Scenario'}</span>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Main Split: Recent Incoming Requests + Pending Approvals / Inventory Alerts */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        {/* Recent Incoming Requests Table */}
        <section className="xl:col-span-2 rounded-xl bg-[#0B101E] border border-white/[0.08] overflow-hidden">
          <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between gap-4">
            <h3 className="font-display text-base font-semibold text-white">
              Recent Incoming Requests
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('processing')}
              className="text-xs text-cyan-400 hover:text-cyan-300 whitespace-nowrap"
            >
              Inspect Pipeline
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] text-xs text-slate-400">
                  <th className="py-3 px-4 font-medium">Request</th>
                  <th className="py-3 px-4 font-medium">Channel & Language</th>
                  <th className="py-3 px-4 font-medium">Decision</th>
                  <th className="py-3 px-4 font-medium text-right">Est. Value</th>
                  <th className="py-3 px-4 font-medium text-right">Approval</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-sm">
                {filteredWorkflows.slice(0, 6).map((wf: OrderWorkflowRecord) => (
                  <tr
                    key={wf.id}
                    onClick={() => {
                      onSelectWorkflow(wf.id);
                      onNavigate('processing');
                    }}
                    className="hover:bg-white/[0.03] cursor-pointer transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-white">
                        {wf.customerMatch.bestMatch?.companyName ||
                          wf.extracted.customerName ||
                          wf.sourceLabel}
                      </div>
                      <div className="text-xs text-slate-400 font-mono mt-0.5">
                        {wf.id} · {wf.itemMatches.length} SKU(s)
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-300 whitespace-nowrap">
                      {formatChannel(wf.channel)} · {wf.extracted.detectedLanguage}
                    </td>
                    <td className="py-3.5 px-4">
                      <DecisionText decision={wf.agentDecision} />
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-200 tabular-nums">
                      {formatInr(wf.estimatedOrderTotal)}
                    </td>
                    <td className="py-3.5 px-4 text-right text-xs text-slate-300 whitespace-nowrap">
                      {wf.approvalStatus}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Right Column: Pending Approvals & Inventory Alerts */}
        <div className="space-y-6">
          <section className="rounded-xl bg-[#0B101E] border border-white/[0.08] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-white">
                Pending Approvals
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('approvals')}
                className="text-xs text-cyan-400 hover:text-cyan-300"
              >
                Open Queue
              </button>
            </div>

            {pendingApprovals.length === 0 ? (
              <p className="text-xs text-slate-400">
                All incoming orders have been reviewed by an operator.
              </p>
            ) : (
              <div className="divide-y divide-white/[0.06]">
                {pendingApprovals.slice(0, 4).map((wf) => (
                  <div
                    key={wf.id}
                    onClick={() => {
                      onSelectWorkflow(wf.id);
                      onNavigate('approvals');
                    }}
                    className="py-3 first:pt-0 last:pb-0 cursor-pointer group"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-slate-100 group-hover:text-cyan-300 transition-colors truncate">
                        {wf.customerMatch.bestMatch?.companyName || wf.sourceLabel}
                      </span>
                      <span className="font-mono text-xs text-amber-300 tabular-nums shrink-0">
                        {formatInr(wf.estimatedOrderTotal)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-1 text-xs text-slate-400">
                      <span>{wf.agentDecision}</span>
                      <span className="font-mono">{wf.id}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-xl bg-[#0B101E] border border-white/[0.08] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-white">
                Inventory Alerts
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('inventory')}
                className="text-xs text-cyan-400 hover:text-cyan-300"
              >
                Manage Stock
              </button>
            </div>

            <div className="divide-y divide-white/[0.06]">
              {lowStockProducts.slice(0, 4).map((prod: ProductRecord) => {
                const free = Math.max(0, prod.stockAvailable - prod.stockReserved);
                return (
                  <div key={prod.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-100 truncate">
                        {prod.name}
                      </div>
                      <div className="text-xs text-slate-400 font-mono">
                        {prod.sku} · Reorder at {prod.reorderLevel}
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-mono text-rose-400 tabular-nums shrink-0">
                      <ShieldAlert className="w-3.5 h-3.5" />
                      {free} free
                    </span>
                  </div>
                );
              })}
              {lowStockProducts.length === 0 && (
                <p className="text-xs text-slate-400">
                  All SKUs are above reorder thresholds.
                </p>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
