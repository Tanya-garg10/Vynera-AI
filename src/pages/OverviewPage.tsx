import { motion } from 'motion/react';
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Cpu,
  FileText,
  Inbox,
  Play,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { NavPageId } from '../components/Sidebar';
import {
  ApprovalText,
  DecisionText,
  formatChannel,
  formatInr,
} from '../components/StatusText';
import { DemoScenarioSpec, WorkspaceState } from '../types/vynera';
import { OperatorSession } from '../utils/session';

interface OverviewPageProps {
  state: WorkspaceState;
  searchQuery: string;
  session: OperatorSession;
  onNavigate: (page: NavPageId) => void;
  onSelectWorkflow: (id: string) => void;
  onRunDemoScenario: (scenario: DemoScenarioSpec) => void;
  processingScenarioKey: string | null;
}

export function OverviewPage({
  state,
  searchQuery,
  session,
  onNavigate,
  onSelectWorkflow,
  onRunDemoScenario,
  processingScenarioKey,
}: OverviewPageProps) {
  const { workflows, products, auditLogs, systemInfo } = state;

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
  const approvedWorkflows = workflows.filter((w) => w.approvalStatus === 'Approved');
  const clarificationNeeded = workflows.filter((w) => w.agentDecision === 'Needs Clarification');
  const cleanMatchCount = workflows.filter(
    (w) => w.agentDecision === 'Approved' || w.agentDecision === 'Partially Approved'
  ).length;
  const clarityRate =
    workflows.length > 0 ? Math.round((cleanMatchCount / workflows.length) * 100) : 0;

  const lowStockProducts = products.filter(
    (p) => p.stockAvailable - p.stockReserved <= p.reorderLevel
  );
  const totalPipelineValue = workflows.reduce((acc, w) => acc + w.estimatedOrderTotal, 0);

  // Real data aggregation for charts (never hardcoded fake metrics)
  const channelCounts = [
    {
      channel: 'WhatsApp',
      count: workflows.filter((w) => w.channel === 'whatsapp_text').length,
      color: '#c4f000',
    },
    {
      channel: 'Voice',
      count: workflows.filter((w) => w.channel === 'voice_note').length,
      color: '#9ad400',
    },
    {
      channel: 'Photo OCR',
      count: workflows.filter((w) => w.channel === 'handwritten_photo').length,
      color: '#8a9a7a',
    },
    {
      channel: 'PDF',
      count: workflows.filter((w) => w.channel === 'pdf_invoice').length,
      color: '#e8a800',
    },
  ];

  const orderValueByWorkflow = workflows.slice(0, 7).map((w) => ({
    id: w.id.replace('WF-2026-', '#'),
    value: Math.round(w.estimatedOrderTotal),
    customer: w.customerMatch.bestMatch?.companyName.split(' ')[0] || 'Buyer',
  }));

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const firstName = session.name.split(' ')[0] || 'Operator';

  // Pipeline stage breakdown from real state
  const stagePipeline = [
    { label: 'Ingested', count: workflows.length, active: true },
    {
      label: 'Extracted',
      count: workflows.filter((w) => w.extracted.items.length > 0).length,
      active: true,
    },
    {
      label: 'SIE Matched',
      count: workflows.filter((w) => !w.itemMatches.some((i) => i.isAmbiguous)).length,
      active: true,
    },
    { label: 'Clarifying', count: clarificationNeeded.length, active: clarificationNeeded.length > 0 },
    { label: 'Human Gate', count: pendingApprovals.length, active: pendingApprovals.length > 0 },
    { label: 'Approved', count: approvedWorkflows.length, active: approvedWorkflows.length > 0 },
  ];

  return (
    <div className="space-y-6">
      {/* Editorial Greeting + Quick Action Bar */}
      <section className="vynera-surface-elevated rounded-2xl p-6 lg:p-8 relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-72 h-72 bg-[#c4f000]/8 rounded-full blur-[90px] pointer-events-none" />
        <div className="relative z-10 flex flex-col xl:flex-row xl:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#c4f000]/12 border border-[#c4f000]/30 text-[11px] font-mono text-[#c4f000]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#c4f000] animate-pulse" />
                {systemInfo.geminiConfigured ? 'Gemini Connected' : 'Local Deterministic Mode'}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#050a08] border border-[rgba(245,240,230,0.09)] text-[11px] font-mono text-[#d4cfcc]">
                <Cpu className="w-3 h-3 text-[#8a9a7a]" />
                {systemInfo.semanticEngineMode}
              </span>
            </div>

            <h2 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold text-[#f5f0e6] tracking-tight leading-[1.08]">
              {getGreeting()}, <span className="italic text-[#c4f000]">{firstName}.</span>
            </h2>

            <p className="text-sm text-[#d4cfcc] font-light leading-relaxed">
              Your operations command center shows live figures from the active workspace ledger—{workflows.length} tracked order workflows, {pendingApprovals.length} awaiting human review, and {lowStockProducts.length} stock alert{lowStockProducts.length === 1 ? '' : 's'}.
            </p>
          </div>

          {/* Quick Action Panel */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('inbox')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#c4f000] hover:bg-[#b2dc00] text-[#050a08] text-xs font-semibold transition-all shadow-[0_0_24px_rgba(196,240,0,0.2)]"
            >
              <Plus className="w-4 h-4" />
              <span>Ingest Message / Upload</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('approvals')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#050a08] hover:bg-[#111915] text-[#f5f0e6] border border-[rgba(245,240,230,0.12)] text-xs font-medium transition-colors"
            >
              <ShieldCheck className="w-4 h-4 text-[#c4f000]" />
              <span>Review Approvals ({pendingApprovals.length})</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('intelligence')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#050a08] hover:bg-[#111915] text-[#d4cfcc] border border-[rgba(245,240,230,0.09)] text-xs font-medium transition-colors"
            >
              <Sparkles className="w-4 h-4 text-[#8a9a7a]" />
              <span>Test SIE Matcher</span>
            </button>
          </div>
        </div>
      </section>

      {/* 4 Compact Live KPI Metrics */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('orders')}
          className="text-left vynera-surface rounded-2xl p-5 hover:border-[#c4f000]/35 transition-all group"
        >
          <div className="flex items-center justify-between text-xs text-[#9a958a]">
            <span>Pipeline Value</span>
            <ArrowUpRight className="w-4 h-4 text-[#8a9a7a] group-hover:text-[#c4f000] transition-colors" />
          </div>
          <div className="font-display text-2xl sm:text-3xl font-semibold text-[#f5f0e6] tabular-nums mt-2">
            {formatInr(totalPipelineValue)}
          </div>
          <div className="text-[11px] font-mono text-[#8a9a7a] mt-2">
            Across {workflows.length} workspace orders
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('approvals')}
          className="text-left vynera-surface rounded-2xl p-5 hover:border-[#e8a800]/45 transition-all group"
        >
          <div className="flex items-center justify-between text-xs text-[#9a958a]">
            <span>Pending Approvals</span>
            <Clock className="w-4 h-4 text-[#e8a800]" />
          </div>
          <div className="font-display text-2xl sm:text-3xl font-semibold text-[#e8a800] tabular-nums mt-2">
            {pendingApprovals.length}
          </div>
          <div className="text-[11px] font-mono text-[#8a9a7a] mt-2">
            {clarificationNeeded.length} needing buyer clarification
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('intelligence')}
          className="text-left vynera-surface rounded-2xl p-5 hover:border-[#c4f000]/35 transition-all group"
        >
          <div className="flex items-center justify-between text-xs text-[#9a958a]">
            <span>Clean Policy Match</span>
            <CheckCircle2 className="w-4 h-4 text-[#c4f000]" />
          </div>
          <div className="font-display text-2xl sm:text-3xl font-semibold text-[#c4f000] tabular-nums mt-2">
            {clarityRate}%
          </div>
          <div className="text-[11px] font-mono text-[#8a9a7a] mt-2">
            {cleanMatchCount} of {workflows.length} passed checks
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('products')}
          className="text-left vynera-surface rounded-2xl p-5 hover:border-[#c44400]/45 transition-all group"
        >
          <div className="flex items-center justify-between text-xs text-[#9a958a]">
            <span>Inventory Alerts</span>
            <ShieldAlert className="w-4 h-4 text-[#e86400]" />
          </div>
          <div className="font-display text-2xl sm:text-3xl font-semibold text-[#e86400] tabular-nums mt-2">
            {lowStockProducts.length}
          </div>
          <div className="text-[11px] font-mono text-[#8a9a7a] mt-2">
            SKUs at or below reorder level
          </div>
        </button>
      </section>

      {/* AI Processing Pipeline Visualization */}
      <section className="vynera-surface rounded-2xl p-5 lg:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-lg font-semibold text-[#f5f0e6]">
              AI Processing Pipeline Flow
            </h3>
            <p className="text-xs text-[#9a958a]">
              Live workflow distribution across extraction, Superlinked semantic matching, and human gate stages.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('analytics')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#c4f000] hover:underline"
          >
            <span>Open Full Analytics</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {stagePipeline.map((stage, idx) => (
            <div
              key={stage.label}
              className="relative p-4 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.08)] flex flex-col justify-between gap-2"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] text-[#8a9a7a]">0{idx + 1}</span>
                <span
                  className={`w-2 h-2 rounded-full ${
                    stage.active ? 'bg-[#c4f000]' : 'bg-[#4a4540]'
                  }`}
                />
              </div>
              <div className="font-display text-2xl font-semibold text-[#f5f0e6] tabular-nums">
                {stage.count}
              </div>
              <div className="text-xs font-medium text-[#d4cfcc]">{stage.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Main Asymmetric Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left 8 Cols: Real Charts + Recent AI Decisions + Incoming Activity */}
        <div className="xl:col-span-8 space-y-6">
          {/* Business Activity Charts (Real Data) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="vynera-surface rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-display text-base font-semibold text-[#f5f0e6]">
                    Order Value by Workflow
                  </h3>
                  <p className="text-[11px] text-[#8a9a7a]">Recent workspace orders (INR)</p>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#050a08] border border-[rgba(245,240,230,0.08)] text-[#c4f000]">
                  LIVE STATE
                </span>
              </div>

              {orderValueByWorkflow.length === 0 ? (
                <div className="h-52 flex items-center justify-center text-xs text-[#9a958a]">
                  No workflow records yet.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={210}>
                  <BarChart data={orderValueByWorkflow}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(245,240,230,0.05)" vertical={false} />
                    <XAxis dataKey="id" stroke="#8a9a7a" fontSize={11} tickLine={false} axisLine={false} />
                    <YAxis stroke="#8a9a7a" fontSize={11} tickLine={false} axisLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0c1310',
                        border: '1px solid rgba(245,240,230,0.12)',
                        borderRadius: '10px',
                        color: '#f5f0e6',
                        fontSize: '12px',
                      }}
                      formatter={(val) => [formatInr(Number(val) || 0), 'Est. Total']}
                    />
                    <Bar dataKey="value" radius={[6, 6, 0, 0]} fill="#c4f000" />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>

            <div className="vynera-surface rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-display text-base font-semibold text-[#f5f0e6]">
                    Intake Channels
                  </h3>
                  <p className="text-[11px] text-[#8a9a7a]">Requests per input modality</p>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#050a08] border border-[rgba(245,240,230,0.08)] text-[#8a9a7a]">
                  MULTIMODAL
                </span>
              </div>

              <ResponsiveContainer width="100%" height={210}>
                <BarChart data={channelCounts} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(245,240,230,0.05)" horizontal={false} />
                  <XAxis type="number" allowDecimals={false} stroke="#8a9a7a" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis type="category" dataKey="channel" stroke="#d4cfcc" fontSize={11} tickLine={false} axisLine={false} width={72} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0c1310',
                      border: '1px solid rgba(245,240,230,0.12)',
                      borderRadius: '10px',
                      color: '#f5f0e6',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" radius={[0, 6, 6, 0]}>
                    {channelCounts.map((entry) => (
                      <Cell key={entry.channel} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Incoming Request Activity */}
          <section className="vynera-surface rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[rgba(245,240,230,0.08)] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Inbox className="w-4 h-4 text-[#c4f000]" />
                <h3 className="font-display text-base font-semibold text-[#f5f0e6]">
                  Incoming Request Activity
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('inbox')}
                className="text-xs text-[#c4f000] hover:underline inline-flex items-center gap-1"
              >
                <span>Open Inbox</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="divide-y divide-[rgba(245,240,230,0.06)]">
              {filteredWorkflows.length === 0 ? (
                <div className="p-8 text-center text-xs text-[#9a958a]">
                  No incoming requests match your search query.
                </div>
              ) : (
                filteredWorkflows.slice(0, 5).map((wf, idx) => (
                  <motion.button
                    key={wf.id}
                    type="button"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.03 }}
                    onClick={() => {
                      onSelectWorkflow(wf.id);
                      onNavigate('orders');
                    }}
                    className="w-full text-left px-5 py-4 hover:bg-[rgba(245,240,230,0.03)] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs text-[#c4f000]">{wf.id}</span>
                        <span className="text-sm font-medium text-[#f5f0e6] truncate">
                          {wf.customerMatch.bestMatch?.companyName || wf.sourceLabel}
                        </span>
                        <span className="text-[11px] font-mono text-[#8a9a7a]">
                          · {formatChannel(wf.channel)} · {wf.extracted.detectedLanguage}
                        </span>
                      </div>
                      <p className="text-xs text-[#9a958a] line-clamp-1">
                        {wf.extracted.transcriptionOrOcrText}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono text-xs text-[#f5f0e6] tabular-nums">
                        {formatInr(wf.estimatedOrderTotal)}
                      </span>
                      <DecisionText decision={wf.agentDecision} />
                    </div>
                  </motion.button>
                ))
              )}
            </div>
          </section>

          {/* Recent AI Decisions (from real Audit Logs) */}
          <section className="vynera-surface rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[rgba(245,240,230,0.08)] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Activity className="w-4 h-4 text-[#c4f000]" />
                <h3 className="font-display text-base font-semibold text-[#f5f0e6]">
                  Recent AI & Operator Decisions
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('activity')}
                className="text-xs text-[#c4f000] hover:underline inline-flex items-center gap-1"
              >
                <span>Audit Trail</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="divide-y divide-[rgba(245,240,230,0.06)]">
              {auditLogs.slice(0, 4).map((log) => (
                <div key={log.id} className="px-5 py-3.5 flex items-start justify-between gap-4">
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-semibold text-[#f5f0e6]">{log.actor}</span>
                      <span className="font-mono text-[11px] text-[#c4f000]">{log.action}</span>
                    </div>
                    <p className="text-xs text-[#9a958a] line-clamp-1">{log.details}</p>
                  </div>
                  <span className="font-mono text-[11px] text-[#6a6560] shrink-0 tabular-nums">
                    {log.timestamp.slice(11, 16)}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right 4 Cols: Pending Approvals, Inventory Alerts, One-Click Demo Scenarios */}
        <div className="xl:col-span-4 space-y-6">
          {/* Pending Approvals */}
          <section className="vynera-surface rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-[#f5f0e6]">
                Pending Approvals
              </h3>
              <span className="font-mono text-xs px-2 py-0.5 rounded-full bg-[#e8a800]/15 text-[#e8a800]">
                {pendingApprovals.length}
              </span>
            </div>

            {pendingApprovals.length === 0 ? (
              <div className="p-5 rounded-xl bg-[#050a08] text-center text-xs text-[#9a958a]">
                All workflows have been reviewed.
              </div>
            ) : (
              <div className="space-y-2.5">
                {pendingApprovals.slice(0, 4).map((wf) => (
                  <button
                    key={wf.id}
                    type="button"
                    onClick={() => {
                      onSelectWorkflow(wf.id);
                      onNavigate('approvals');
                    }}
                    className="w-full text-left p-3.5 rounded-xl bg-[#050a08] hover:border-[#c4f000]/35 border border-[rgba(245,240,230,0.07)] transition-colors space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#f5f0e6] truncate">
                        {wf.customerMatch.bestMatch?.companyName || wf.sourceLabel}
                      </span>
                      <span className="font-mono text-xs text-[#c4f000] tabular-nums shrink-0">
                        {formatInr(wf.estimatedOrderTotal)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] text-[#8a9a7a]">{wf.id}</span>
                      <ApprovalText status={wf.approvalStatus} />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Inventory Alerts */}
          <section className="vynera-surface rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-[#f5f0e6]">
                Inventory Alerts
              </h3>
              <span className="font-mono text-xs px-2 py-0.5 rounded-full bg-[#c44400]/20 text-[#e86400]">
                {lowStockProducts.length}
              </span>
            </div>

            {lowStockProducts.length === 0 ? (
              <div className="p-5 rounded-xl bg-[#050a08] text-center text-xs text-[#9a958a]">
                All catalogue SKUs are above reorder level.
              </div>
            ) : (
              <div className="space-y-2.5">
                {lowStockProducts.slice(0, 4).map((prod) => {
                  const free = Math.max(0, prod.stockAvailable - prod.stockReserved);
                  return (
                    <button
                      key={prod.id}
                      type="button"
                      onClick={() => onNavigate('products')}
                      className="w-full text-left p-3.5 rounded-xl bg-[#050a08] hover:border-[#e86400]/40 border border-[rgba(245,240,230,0.07)] transition-colors space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-[#f5f0e6] truncate">
                          {prod.name}
                        </span>
                        <span className="font-mono text-xs text-[#e86400] shrink-0 tabular-nums">
                          {free} free
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-[#8a9a7a]">
                        {prod.sku} · Reorder at {prod.reorderLevel} {prod.unit}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Quick Scenario Runners */}
          <section className="vynera-surface rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-semibold text-[#f5f0e6]">
                  Live Test Scenarios
                </h3>
                <p className="text-[11px] text-[#8a9a7a]">Execute real API pipeline runs</p>
              </div>
              <FileText className="w-4 h-4 text-[#8a9a7a]" />
            </div>

            <div className="space-y-2.5">
              {state.demoScenarios.slice(0, 3).map((sc) => {
                const running = processingScenarioKey === sc.key;
                return (
                  <div
                    key={sc.key}
                    className="p-3.5 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.07)] space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                      <span className="text-[#c4f000]">{sc.language}</span>
                      <span className="text-[#8a9a7a]">{formatChannel(sc.channel)}</span>
                    </div>
                    <div className="text-xs font-medium text-[#f5f0e6] leading-snug">
                      {sc.title}
                    </div>
                    <button
                      type="button"
                      disabled={Boolean(processingScenarioKey)}
                      onClick={() => onRunDemoScenario(sc)}
                      className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[#c4f000]/12 hover:bg-[#c4f000]/20 text-[#c4f000] border border-[#c4f000]/25 text-xs font-medium disabled:opacity-50 transition-colors"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>{running ? 'Processing...' : 'Run Pipeline'}</span>
                    </button>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => onNavigate('inbox')}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[rgba(245,240,230,0.04)] hover:bg-[rgba(245,240,230,0.08)] text-xs font-medium text-[#d4cfcc] border border-[rgba(245,240,230,0.08)] transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Custom Audio / Photo / PDF</span>
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
