import {
  Check,
  Code2,
  Copy,
  HelpCircle,
  Loader2,
  Search,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { useState } from 'react';
import { NavPageId } from '../components/Sidebar';
import {
  ApprovalText,
  DecisionText,
  formatChannel,
  formatInr,
  RuleStatusText,
} from '../components/StatusText';
import { Drawer, Modal } from '../components/ui/ModalDrawer';
import { InputChannel, OrderWorkflowRecord } from '../types/vynera';

interface OrderProcessingPageProps {
  workflows: OrderWorkflowRecord[];
  selectedWorkflowId: string | null;
  onSelectWorkflow: (id: string) => void;
  onClarifyWorkflow: (
    workflowId: string,
    payload: {
      clarificationText?: string;
      selectedProductByIndex?: Record<string, string>;
      selectedCustomerId?: string;
    }
  ) => Promise<void>;
  onNavigate: (page: NavPageId) => void;
}

type StatusTab = 'all' | 'pending' | 'approved' | 'clarification' | 'hold';

export function OrderProcessingPage({
  workflows,
  selectedWorkflowId,
  onSelectWorkflow,
  onClarifyWorkflow,
  onNavigate,
}: OrderProcessingPageProps) {
  const [statusTab, setStatusTab] = useState<StatusTab>('all');
  const [channelFilter, setChannelFilter] = useState<'all' | InputChannel>('all');
  const [localSearch, setLocalSearch] = useState('');
  const [detailDrawerOpen, setDetailDrawerOpen] = useState(false);
  const [jsonModalOpen, setJsonModalOpen] = useState(false);
  const [copiedJson, setCopiedJson] = useState(false);

  const [clarifyNote, setClarifyNote] = useState('');
  const [selectedProducts, setSelectedProducts] = useState<Record<string, string>>({});
  const [isClarifying, setIsClarifying] = useState(false);

  const filtered = workflows.filter((wf) => {
    if (statusTab === 'pending' && wf.approvalStatus !== 'Pending Review') return false;
    if (statusTab === 'approved' && wf.approvalStatus !== 'Approved') return false;
    if (statusTab === 'clarification' && wf.agentDecision !== 'Needs Clarification') return false;
    if (
      statusTab === 'hold' &&
      wf.agentDecision !== 'On Hold' &&
      wf.agentDecision !== 'Rejected' &&
      wf.approvalStatus !== 'Rejected'
    ) {
      return false;
    }
    if (channelFilter !== 'all' && wf.channel !== channelFilter) return false;
    if (!localSearch.trim()) return true;
    const q = localSearch.toLowerCase();
    return (
      wf.id.toLowerCase().includes(q) ||
      wf.sourceLabel.toLowerCase().includes(q) ||
      (wf.customerMatch.bestMatch?.companyName.toLowerCase().includes(q) ?? false) ||
      wf.itemMatches.some((i) => i.bestMatch?.name.toLowerCase().includes(q))
    );
  });

  const active =
    workflows.find((w) => w.id === selectedWorkflowId) || filtered[0] || workflows[0] || null;

  const openOrderDetail = (id: string) => {
    onSelectWorkflow(id);
    setSelectedProducts({});
    setClarifyNote('');
    setDetailDrawerOpen(true);
  };

  const handleCopyJson = () => {
    if (!active) return;
    navigator.clipboard.writeText(JSON.stringify(active, null, 2));
    setCopiedJson(true);
    setTimeout(() => setCopiedJson(false), 1800);
  };

  const handleClarifySubmit = async () => {
    if (!active) return;
    setIsClarifying(true);
    try {
      await onClarifyWorkflow(active.id, {
        clarificationText: clarifyNote.trim() || undefined,
        selectedProductByIndex:
          Object.keys(selectedProducts).length > 0 ? selectedProducts : undefined,
      });
      setClarifyNote('');
      setSelectedProducts({});
    } finally {
      setIsClarifying(false);
    }
  };

  const tabs: Array<{ id: StatusTab; label: string; count: number }> = [
    { id: 'all', label: 'All Orders', count: workflows.length },
    {
      id: 'pending',
      label: 'Pending Review',
      count: workflows.filter((w) => w.approvalStatus === 'Pending Review').length,
    },
    {
      id: 'clarification',
      label: 'Needs Clarification',
      count: workflows.filter((w) => w.agentDecision === 'Needs Clarification').length,
    },
    {
      id: 'approved',
      label: 'Approved',
      count: workflows.filter((w) => w.approvalStatus === 'Approved').length,
    },
    {
      id: 'hold',
      label: 'On Hold / Rejected',
      count: workflows.filter(
        (w) =>
          w.agentDecision === 'On Hold' ||
          w.agentDecision === 'Rejected' ||
          w.approvalStatus === 'Rejected'
      ).length,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Status Tabs + Filters */}
      <section className="vynera-surface rounded-2xl p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusTab(tab.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium transition-colors ${
                  statusTab === tab.id
                    ? 'bg-[#c4f000] text-[#050a08] font-semibold'
                    : 'bg-[#050a08] text-[#9a958a] border border-[rgba(245,240,230,0.08)] hover:text-[#f5f0e6]'
                }`}
              >
                <span>{tab.label}</span>
                <span className="font-mono text-[11px] opacity-80">{tab.count}</span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#8a9a7a] absolute left-3 top-2.5 pointer-events-none" />
              <input
                type="text"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="Search order ID, buyer, SKU..."
                className="pl-8 pr-3 py-2 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.09)] text-xs text-[#f5f0e6] placeholder:text-[#6a6560] focus:outline-none focus:border-[#c4f000]/45"
              />
            </div>

            <select
              value={channelFilter}
              onChange={(e) => setChannelFilter(e.target.value as 'all' | InputChannel)}
              aria-label="Filter by channel"
              className="px-3 py-2 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.09)] text-xs text-[#f5f0e6] focus:outline-none focus:border-[#c4f000]/45"
            >
              <option value="all">All Channels</option>
              <option value="whatsapp_text">WhatsApp Text</option>
              <option value="voice_note">Voice Note</option>
              <option value="handwritten_photo">Handwritten Photo</option>
              <option value="pdf_invoice">PDF Invoice</option>
            </select>
          </div>
        </div>
      </section>

      {/* Main Orders Table + Inline Active Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Orders List / Table (7 cols) */}
        <section className="xl:col-span-7 vynera-surface rounded-2xl overflow-hidden">
          {filtered.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <h3 className="font-display text-lg font-semibold text-[#f5f0e6]">
                No orders match current filters
              </h3>
              <p className="text-xs text-[#9a958a]">
                Adjust status tabs or ingest a new request in the Intelligent Inbox.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('inbox')}
                className="px-4 py-2 rounded-xl bg-[#c4f000] text-[#050a08] text-xs font-semibold"
              >
                Go to Intelligent Inbox
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[rgba(245,240,230,0.08)] text-[11px] font-mono uppercase tracking-wider text-[#8a9a7a]">
                    <th className="py-3.5 px-4 font-medium">Order</th>
                    <th className="py-3.5 px-4 font-medium">Customer & Channel</th>
                    <th className="py-3.5 px-4 font-medium text-right">Est. Value</th>
                    <th className="py-3.5 px-4 font-medium">AI Decision</th>
                    <th className="py-3.5 px-4 font-medium">Approval</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[rgba(245,240,230,0.06)] text-xs">
                  {filtered.map((wf) => {
                    const isSelected = active?.id === wf.id;
                    return (
                      <tr
                        key={wf.id}
                        onClick={() => openOrderDetail(wf.id)}
                        className={`cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-[#c4f000]/8'
                            : 'hover:bg-[rgba(245,240,230,0.03)]'
                        }`}
                      >
                        <td className="py-3.5 px-4 font-mono text-[#c4f000] whitespace-nowrap">
                          {wf.id}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-medium text-[#f5f0e6]">
                            {wf.customerMatch.bestMatch?.companyName || wf.sourceLabel}
                          </div>
                          <div className="text-[11px] text-[#8a9a7a] mt-0.5">
                            {formatChannel(wf.channel)} · {wf.itemMatches.length} line(s)
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-[#f5f0e6] tabular-nums whitespace-nowrap">
                          {formatInr(wf.estimatedOrderTotal)}
                        </td>
                        <td className="py-3.5 px-4">
                          <DecisionText decision={wf.agentDecision} />
                        </td>
                        <td className="py-3.5 px-4">
                          <ApprovalText status={wf.approvalStatus} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Sticky Order Inspector Panel (5 cols) */}
        <section className="xl:col-span-5 vynera-surface-elevated rounded-2xl p-5 space-y-5">
          {!active ? (
            <div className="py-12 text-center text-xs text-[#9a958a]">
              Select an order to inspect extraction, matching, and approval history.
            </div>
          ) : (
            <>
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-[rgba(245,240,230,0.08)]">
                <div>
                  <div className="font-mono text-xs text-[#c4f000]">{active.id}</div>
                  <h3 className="font-display text-xl font-semibold text-[#f5f0e6] mt-0.5">
                    {active.customerMatch.bestMatch?.companyName || active.sourceLabel}
                  </h3>
                  <div className="text-[11px] text-[#8a9a7a] mt-1">
                    {formatChannel(active.channel)} · {active.extracted.detectedLanguage}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setJsonModalOpen(true)}
                    title="View Structured JSON"
                    className="p-2 rounded-lg bg-[#050a08] border border-[rgba(245,240,230,0.09)] text-[#d4cfcc] hover:text-[#c4f000]"
                  >
                    <Code2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDetailDrawerOpen(true)}
                    className="px-3 py-1.5 rounded-lg bg-[#c4f000]/12 border border-[#c4f000]/30 text-[#c4f000] text-xs font-medium"
                  >
                    Full Detail
                  </button>
                </div>
              </div>

              {/* Clarification Loop if Needed */}
              {active.agentDecision === 'Needs Clarification' && (
                <div className="p-4 rounded-xl bg-[#e8a800]/10 border border-[#e8a800]/30 space-y-3">
                  <div className="flex items-start gap-2.5">
                    <HelpCircle className="w-4 h-4 text-[#e8a800] shrink-0 mt-0.5" />
                    <div>
                      <div className="text-xs font-semibold text-[#f5f0e6]">
                        Clarification Required
                      </div>
                      <p className="text-[11px] text-[#d4cfcc] mt-0.5">
                        {active.decisionExplanation}
                      </p>
                    </div>
                  </div>

                  {active.itemMatches.map((item, idx) =>
                    item.needsClarification ? (
                      <div key={idx} className="space-y-1.5 pt-1">
                        <div className="text-[11px] text-[#f5f0e6]">
                          "{item.rawProductText}"
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {item.candidates.slice(0, 3).map((cand) => {
                            const chosen = selectedProducts[String(idx)] === cand.id;
                            return (
                              <button
                                key={cand.id}
                                type="button"
                                onClick={() =>
                                  setSelectedProducts((prev) => ({ ...prev, [String(idx)]: cand.id }))
                                }
                                className={`px-2.5 py-1 rounded-lg text-[11px] border transition-colors ${
                                  chosen
                                    ? 'bg-[#c4f000] text-[#050a08] border-[#c4f000] font-semibold'
                                    : 'bg-[#050a08] text-[#d4cfcc] border-[rgba(245,240,230,0.1)] hover:border-[#c4f000]/40'
                                }`}
                              >
                                {cand.label} ({Math.round(cand.score * 100)}%)
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ) : null
                  )}

                  <div className="flex gap-2 pt-1">
                    <input
                      type="text"
                      value={clarifyNote}
                      onChange={(e) => setClarifyNote(e.target.value)}
                      placeholder="Or type buyer clarification..."
                      className="flex-1 px-3 py-2 rounded-lg bg-[#050a08] border border-[rgba(245,240,230,0.1)] text-xs text-[#f5f0e6] placeholder:text-[#6a6560] focus:outline-none focus:border-[#c4f000]/45"
                    />
                    <button
                      type="button"
                      disabled={
                        isClarifying ||
                        (!clarifyNote.trim() && Object.keys(selectedProducts).length === 0)
                      }
                      onClick={handleClarifySubmit}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#c4f000] text-[#050a08] text-xs font-semibold disabled:opacity-50"
                    >
                      {isClarifying ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Send className="w-3.5 h-3.5" />
                      )}
                      <span>Re-Evaluate</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Line Items */}
              <div className="space-y-2">
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#8a9a7a]">
                  Matched Line Items ({active.itemMatches.length})
                </div>
                <div className="space-y-2">
                  {active.itemMatches.map((item, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.07)] flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-[#f5f0e6] truncate">
                          {item.bestMatch?.name || item.rawProductText}
                        </div>
                        <div className="text-[11px] font-mono text-[#8a9a7a]">
                          Raw: "{item.rawProductText}" · Gap {Math.round(item.ambiguityGap * 100)}%
                        </div>
                      </div>
                      <div className="text-right shrink-0 font-mono text-xs">
                        <div className="text-[#f5f0e6]">
                          {item.quantity ?? '?'} {item.unit || item.bestMatch?.unit || ''}
                        </div>
                        <div className={item.isAmbiguous ? 'text-[#e8a800]' : 'text-[#c4f000]'}>
                          {Math.round(item.bestScore * 100)}%
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Rule Validation Summary */}
              <div className="space-y-2">
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#8a9a7a]">
                  Business Rules
                </div>
                <div className="space-y-1.5">
                  {active.ruleChecks.map((rule) => (
                    <div
                      key={rule.ruleId}
                      className="p-2.5 rounded-lg bg-[#050a08] border border-[rgba(245,240,230,0.06)] flex items-center justify-between gap-2"
                    >
                      <span className="text-xs text-[#d4cfcc]">{rule.ruleName}</span>
                      <RuleStatusText status={rule.status} />
                    </div>
                  ))}
                </div>
              </div>

              {/* Approval History + CTA */}
              <div className="pt-3 border-t border-[rgba(245,240,230,0.08)] flex items-center justify-between gap-3">
                <div className="text-xs text-[#9a958a]">
                  {active.approvedBy ? `Reviewed by ${active.approvedBy}` : 'Awaiting operator sign-off'}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onSelectWorkflow(active.id);
                    onNavigate('approvals');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#c4f000] hover:bg-[#b2dc00] text-[#050a08] text-xs font-semibold"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Approval Center</span>
                </button>
              </div>
            </>
          )}
        </section>
      </div>

      {/* Detailed Side Drawer */}
      <Drawer
        open={detailDrawerOpen && Boolean(active)}
        onClose={() => setDetailDrawerOpen(false)}
        title={active ? `${active.id} · Order Details` : 'Order Details'}
        subtitle={
          active
            ? `${active.customerMatch.bestMatch?.companyName || active.sourceLabel} · ${formatChannel(
                active.channel
              )}`
            : undefined
        }
      >
        {active && (
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-3">
              <DecisionText decision={active.agentDecision} />
              <ApprovalText status={active.approvalStatus} />
            </div>

            <div className="space-y-2">
              <div className="text-xs font-mono uppercase tracking-wider text-[#8a9a7a]">
                Original Input & Transcription
              </div>
              {active.mediaUrl && active.mediaMimeType?.startsWith('image/') && (
                <img
                  src={active.mediaUrl}
                  alt="Order photograph"
                  className="rounded-xl max-h-56 object-contain bg-[#050a08] border border-[rgba(245,240,230,0.08)] w-full"
                />
              )}
              <div className="p-3.5 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.08)] text-xs text-[#f5f0e6] leading-relaxed">
                {active.extracted.transcriptionOrOcrText}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-mono uppercase tracking-wider text-[#8a9a7a]">
                Business Rules Breakdown
              </div>
              {active.ruleChecks.map((rule) => (
                <div
                  key={rule.ruleId}
                  className="p-3 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.07)] space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#f5f0e6]">{rule.ruleName}</span>
                    <RuleStatusText status={rule.status} />
                  </div>
                  <p className="text-[11px] text-[#9a958a]">{rule.details}</p>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <div className="text-xs font-mono uppercase tracking-wider text-[#8a9a7a]">
                Multilingual Reply Draft ({active.generatedReply.language})
              </div>
              <div className="p-3.5 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.08)] text-xs text-[#d4cfcc] leading-relaxed">
                {active.generatedReply.body}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-mono uppercase tracking-wider text-[#8a9a7a]">
                Approval & Audit History
              </div>
              <div className="space-y-2">
                {active.auditTrail.map((entry) => (
                  <div
                    key={entry.id}
                    className="p-3 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.07)] space-y-1"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-mono text-[#c4f000]">{entry.action}</span>
                      <span className="font-mono text-[#6a6560]">
                        {entry.timestamp.replace('T', ' ').slice(0, 19)}
                      </span>
                    </div>
                    <div className="text-xs text-[#d4cfcc]">{entry.details}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Drawer>

      {/* Structured JSON Modal */}
      <Modal
        open={jsonModalOpen && Boolean(active)}
        onClose={() => setJsonModalOpen(false)}
        title={active ? `Structured Record · ${active.id}` : 'Structured JSON'}
        subtitle="Exact extraction, semantic candidates, and rule evaluation payload"
      >
        {active && (
          <div className="space-y-3">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleCopyJson}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#050a08] border border-[rgba(245,240,230,0.1)] text-xs text-[#f5f0e6]"
              >
                {copiedJson ? (
                  <Check className="w-3.5 h-3.5 text-[#c4f000]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedJson ? 'Copied' : 'Copy JSON'}</span>
              </button>
            </div>
            <pre className="p-4 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.08)] text-[11px] font-mono text-[#d4cfcc] overflow-x-auto max-h-[60vh]">
              {JSON.stringify(active, null, 2)}
            </pre>
          </div>
        )}
      </Modal>
    </div>
  );
}
