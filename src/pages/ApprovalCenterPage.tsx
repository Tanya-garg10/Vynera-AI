import {
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  Loader2,
  MessageSquareWarning,
  PackageCheck,
  Send,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  ApprovalText,
  DecisionText,
  formatChannel,
  formatInr,
  RuleStatusText,
} from '../components/StatusText';
import {
  ApprovalStatus,
  CustomerRecord,
  OrderWorkflowRecord,
  ProductRecord,
} from '../types/vynera';

interface ApprovalCenterPageProps {
  workflows: OrderWorkflowRecord[];
  customers: CustomerRecord[];
  products: ProductRecord[];
  selectedWorkflowId: string | null;
  onSelectWorkflow: (id: string) => void;
  onApproveAction: (
    workflowId: string,
    payload: {
      decision: ApprovalStatus;
      notes: string;
      editedReplyBody: string;
      sendImmediately: boolean;
    }
  ) => Promise<void>;
  onSendReply: (workflowId: string) => Promise<void>;
}

export function ApprovalCenterPage({
  workflows,
  customers,
  products,
  selectedWorkflowId,
  onSelectWorkflow,
  onApproveAction,
  onSendReply,
}: ApprovalCenterPageProps) {
  const [filter, setFilter] = useState<'all' | 'pending'>('pending');
  const filtered = workflows.filter((w) =>
    filter === 'pending' ? w.approvalStatus === 'Pending Review' : true
  );
  const active =
    workflows.find((w) => w.id === selectedWorkflowId) || filtered[0] || workflows[0] || null;

  const [notes, setNotes] = useState('');
  const [replyDraft, setReplyDraft] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (active) {
      setReplyDraft(active.generatedReply.body);
      setNotes(active.approvalNotes || '');
    }
  }, [active?.id, active?.generatedReply.body, active?.approvalNotes]);

  const handleDecision = async (decision: ApprovalStatus, sendImmediately: boolean) => {
    if (!active) return;
    setSubmitting(true);
    try {
      await onApproveAction(active.id, {
        decision,
        notes,
        editedReplyBody: replyDraft,
        sendImmediately,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const matchedCustomer = active?.customerMatch.bestMatch
    ? customers.find((c) => c.id === active.customerMatch.bestMatch?.id) ||
      active.customerMatch.bestMatch
    : null;

  const creditUsagePct = matchedCustomer
    ? Math.min(100, Math.round((matchedCustomer.outstandingBalance / matchedCustomer.creditLimit) * 100))
    : 0;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left 4 cols: Approval Queue */}
      <section className="xl:col-span-4 vynera-surface rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-[rgba(245,240,230,0.08)] flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold text-[#f5f0e6]">
              Approval Queue
            </h2>
            <p className="text-[11px] text-[#8a9a7a]">
              Monetary commitments require human sign-off
            </p>
          </div>
          <div className="flex p-0.5 rounded-lg bg-[#050a08] border border-[rgba(245,240,230,0.08)]">
            <button
              type="button"
              onClick={() => setFilter('pending')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium ${
                filter === 'pending' ? 'bg-[#c4f000] text-[#050a08] font-semibold' : 'text-[#9a958a]'
              }`}
            >
              Pending
            </button>
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium ${
                filter === 'all' ? 'bg-[#c4f000] text-[#050a08] font-semibold' : 'text-[#9a958a]'
              }`}
            >
              All ({workflows.length})
            </button>
          </div>
        </div>

        <div className="divide-y divide-[rgba(245,240,230,0.06)] max-h-[720px] overflow-y-auto">
          {filtered.length === 0 && (
            <div className="p-8 text-xs text-[#9a958a] text-center">
              No pending approvals right now.
            </div>
          )}
          {filtered.map((wf) => {
            const isSelected = active?.id === wf.id;
            return (
              <button
                key={wf.id}
                type="button"
                onClick={() => onSelectWorkflow(wf.id)}
                className={`w-full text-left p-4 transition-colors space-y-2 border-l-2 ${
                  isSelected
                    ? 'bg-[#c4f000]/8 border-l-[#c4f000]'
                    : 'border-l-transparent hover:bg-[rgba(245,240,230,0.03)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-[#f5f0e6] truncate">
                    {wf.customerMatch.bestMatch?.companyName || wf.sourceLabel}
                  </span>
                  <span className="font-mono text-xs text-[#c4f000] tabular-nums shrink-0">
                    {formatInr(wf.estimatedOrderTotal)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 text-[11px] text-[#8a9a7a]">
                  <span>
                    {wf.id} · {formatChannel(wf.channel)}
                  </span>
                  <ApprovalText status={wf.approvalStatus} />
                </div>
                <div>
                  <DecisionText decision={wf.agentDecision} />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Right 8 cols: Decision Review Interface */}
      <section className="xl:col-span-8 vynera-surface-elevated rounded-2xl p-6 space-y-6">
        {!active ? (
          <div className="py-16 text-center text-sm text-[#9a958a]">
            Select a workflow from the queue to review.
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[rgba(245,240,230,0.08)]">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-mono text-[#8a9a7a]">
                  <span className="text-[#c4f000]">{active.id}</span>
                  <span>·</span>
                  <span>{formatChannel(active.channel)}</span>
                  <span>·</span>
                  <span>{active.extracted.detectedLanguage}</span>
                </div>
                <h3 className="font-display text-2xl font-semibold text-[#f5f0e6]">
                  {active.customerMatch.bestMatch?.companyName ||
                    active.extracted.customerName ||
                    active.sourceLabel}
                </h3>
              </div>
              <div className="sm:text-right">
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#8a9a7a]">
                  Monetary Commitment
                </div>
                <div className="font-display text-3xl font-semibold text-[#c4f000] tabular-nums">
                  {formatInr(active.estimatedOrderTotal)}
                </div>
              </div>
            </div>

            {/* Original Request + AI Recommendation */}
            <div className="grid lg:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.08)] space-y-2">
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#8a9a7a]">
                  Original Request
                </div>
                <p className="text-xs text-[#f5f0e6] leading-relaxed">
                  {active.extracted.transcriptionOrOcrText}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.08)] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-[#8a9a7a]">
                    AI Recommendation
                  </span>
                  <DecisionText decision={active.agentDecision} />
                </div>
                <p className="text-xs text-[#d4cfcc] leading-relaxed">
                  {active.decisionExplanation}
                </p>
              </div>
            </div>

            {/* Customer Credit Status & Inventory Checks */}
            <div className="grid lg:grid-cols-2 gap-4">
              {/* Customer Credit Status */}
              <div className="p-4 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.08)] space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#f5f0e6]">
                    <CreditCard className="w-4 h-4 text-[#c4f000]" />
                    <span>Customer Credit Status</span>
                  </div>
                  {matchedCustomer && (
                    <span className="text-[11px] font-mono text-[#8a9a7a]">
                      {matchedCustomer.tier} · {matchedCustomer.paymentTerms}
                    </span>
                  )}
                </div>

                {matchedCustomer ? (
                  <div className="space-y-2.5">
                    <div className="flex justify-between text-xs font-mono">
                      <span className="text-[#9a958a]">
                        Outstanding: {formatInr(matchedCustomer.outstandingBalance)}
                      </span>
                      <span className="text-[#f5f0e6]">
                        Limit: {formatInr(matchedCustomer.creditLimit)}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[rgba(245,240,230,0.08)] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          creditUsagePct > 85 ? 'bg-[#e86400]' : 'bg-[#c4f000]'
                        }`}
                        style={{ width: `${creditUsagePct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-[#8a9a7a]">{creditUsagePct}% credit utilized</span>
                      <span
                        className={
                          matchedCustomer.overdueDays > 25
                            ? 'text-[#e86400] font-mono font-semibold'
                            : 'text-[#c4f000] font-mono'
                        }
                      >
                        Overdue: {matchedCustomer.overdueDays} days
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="text-xs text-[#e8a800] flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4" />
                    <span>No verified customer account linked yet.</span>
                  </div>
                )}
              </div>

              {/* Live Inventory Checks */}
              <div className="p-4 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.08)] space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#f5f0e6]">
                  <PackageCheck className="w-4 h-4 text-[#c4f000]" />
                  <span>Live Inventory Checks</span>
                </div>
                <div className="space-y-2">
                  {active.itemMatches.map((item, i) => {
                    const prod = products.find((p) => p.id === item.bestMatch?.id);
                    const free = prod ? Math.max(0, prod.stockAvailable - prod.stockReserved) : 0;
                    const reqQty = item.quantity || 0;
                    const sufficient = prod ? free >= reqQty : false;

                    return (
                      <div
                        key={i}
                        className="flex items-center justify-between gap-2 text-xs py-1 border-b last:border-b-0 border-[rgba(245,240,230,0.06)]"
                      >
                        <span className="text-[#d4cfcc] truncate">
                          {prod?.sku || item.rawProductText}
                        </span>
                        <span
                          className={`font-mono shrink-0 ${
                            sufficient ? 'text-[#c4f000]' : 'text-[#e8a800]'
                          }`}
                        >
                          Need {reqQty} · Free {free}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Matched Line Items Table */}
            <div className="space-y-2">
              <div className="text-xs font-mono uppercase tracking-wider text-[#8a9a7a]">
                Extracted & Matched Order Lines
              </div>
              <div className="overflow-x-auto border border-[rgba(245,240,230,0.08)] rounded-xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[rgba(245,240,230,0.08)] text-[#8a9a7a] bg-[#050a08]">
                      <th className="py-2.5 px-3 font-medium">SKU / Product</th>
                      <th className="py-2.5 px-3 font-medium text-right">Qty</th>
                      <th className="py-2.5 px-3 font-medium text-right">Unit Price</th>
                      <th className="py-2.5 px-3 font-medium text-right">Line Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[rgba(245,240,230,0.06)]">
                    {active.itemMatches.map((item, i) => {
                      const price = item.unitPriceProvided || item.bestMatch?.unitPrice || 0;
                      const qty = item.quantity || 0;
                      return (
                        <tr key={i}>
                          <td className="py-2.5 px-3">
                            <div className="text-[#f5f0e6] font-medium">
                              {item.bestMatch?.name || item.rawProductText}
                            </div>
                            <div className="text-[11px] text-[#8a9a7a]">
                              Raw: "{item.rawProductText}" · {Math.round(item.bestScore * 100)}% match
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#d4cfcc]">
                            {qty} {item.bestMatch?.unit || item.unit || ''}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#f5f0e6]">
                            {formatInr(price)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#c4f000]">
                            {formatInr(price * qty)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Policy Rules */}
            <div className="grid sm:grid-cols-2 gap-3">
              {active.ruleChecks.map((r) => (
                <div
                  key={r.ruleId}
                  className="p-3 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.07)] space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#f5f0e6]">{r.ruleName}</span>
                    <RuleStatusText status={r.status} />
                  </div>
                  <p className="text-[11px] text-[#9a958a]">{r.details}</p>
                </div>
              ))}
            </div>

            {/* Editable Outbound Multilingual Reply & Review Notes */}
            <div className="space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-[#d4cfcc]">
                    Outbound Customer Reply ({active.generatedReply.language})
                  </label>
                  <span className="text-[11px] font-mono text-[#8a9a7a]">
                    {active.generatedReply.sentToCustomer
                      ? `Dispatched ${active.generatedReply.sentAt?.slice(0, 16).replace('T', ' ')}`
                      : 'Held until human approval'}
                  </span>
                </div>
                <textarea
                  rows={4}
                  value={replyDraft}
                  onChange={(e) => setReplyDraft(e.target.value)}
                  className="w-full px-3.5 py-3 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.1)] text-sm text-[#f5f0e6] focus:outline-none focus:border-[#c4f000]/50 leading-relaxed"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#d4cfcc] mb-1.5">
                  Supervisor Review Notes (Recorded in Audit Log)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Verified credit extension with accounts team; dispatch via morning van."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.1)] text-sm text-[#f5f0e6] placeholder:text-[#6a6560] focus:outline-none focus:border-[#c4f000]/50"
                />
              </div>
            </div>

            {/* Human-in-the-loop Gate */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[rgba(245,240,230,0.08)]">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleDecision('Approved', true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-[#c4f000] hover:bg-[#b2dc00] text-[#050a08] disabled:opacity-50 whitespace-nowrap shadow-[0_0_20px_rgba(196,240,0,0.18)]"
                >
                  {submitting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4" />
                  )}
                  <span>Approve, Reserve Stock & Send Reply</span>
                </button>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleDecision('Changes Requested', false)}
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-medium bg-[#050a08] hover:bg-[#111915] text-[#f5f0e6] border border-[rgba(245,240,230,0.12)] disabled:opacity-50 whitespace-nowrap"
                >
                  <MessageSquareWarning className="w-4 h-4 text-[#e8a800]" />
                  <span>Request Changes</span>
                </button>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleDecision('Rejected', false)}
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-medium bg-[#c44400]/15 hover:bg-[#c44400]/25 text-[#e86400] border border-[#c44400]/35 disabled:opacity-50 whitespace-nowrap"
                >
                  <XCircle className="w-4 h-4" />
                  <span>Reject</span>
                </button>
              </div>

              {!active.generatedReply.sentToCustomer &&
                active.agentDecision === 'Needs Clarification' && (
                  <button
                    type="button"
                    onClick={() => onSendReply(active.id)}
                    className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-[#7ab800] hover:bg-[#9ad400] text-[#050a08] whitespace-nowrap"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send Clarification Query</span>
                  </button>
                )}
            </div>

            <div className="flex items-center gap-2 text-[11px] text-[#8a9a7a]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#c4f000]" />
              <span>
                Human-in-the-loop invariant: Vynera never reserves inventory or dispatches monetary confirmations automatically.
              </span>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
