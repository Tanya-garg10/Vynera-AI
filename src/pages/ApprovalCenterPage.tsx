import { CheckCircle2, Loader2, MessageSquareWarning, Send, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  ApprovalText,
  DecisionText,
  formatChannel,
  formatInr,
  RuleStatusText,
} from '../components/StatusText';
import { ApprovalStatus, OrderWorkflowRecord } from '../types/vynera';

interface ApprovalCenterPageProps {
  workflows: OrderWorkflowRecord[];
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

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left 4 cols: Approval Queue */}
      <section className="xl:col-span-4 rounded-xl bg-[#0B101E] border border-white/[0.08] overflow-hidden">
        <div className="p-4 border-b border-white/[0.08] flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-semibold text-white">
            Approval Queue
          </h2>
          <div className="flex p-0.5 rounded-lg bg-[#060913] border border-white/[0.08]">
            <button
              type="button"
              onClick={() => setFilter('pending')}
              className={`px-2.5 py-1 rounded text-xs font-medium ${
                filter === 'pending' ? 'bg-violet-600/30 text-white' : 'text-slate-400'
              }`}
            >
              Pending
            </button>
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-2.5 py-1 rounded text-xs font-medium ${
                filter === 'all' ? 'bg-violet-600/30 text-white' : 'text-slate-400'
              }`}
            >
              All ({workflows.length})
            </button>
          </div>
        </div>

        <div className="divide-y divide-white/[0.06] max-h-[680px] overflow-y-auto">
          {filtered.length === 0 && (
            <div className="p-6 text-xs text-slate-400 text-center">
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
                className={`w-full text-left p-4 transition-colors space-y-1.5 ${
                  isSelected ? 'bg-violet-600/10' : 'hover:bg-white/[0.03]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-white truncate">
                    {wf.customerMatch.bestMatch?.companyName || wf.sourceLabel}
                  </span>
                  <span className="font-mono text-xs text-slate-300 tabular-nums shrink-0">
                    {formatInr(wf.estimatedOrderTotal)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                  <span>{formatChannel(wf.channel)}</span>
                  <ApprovalText status={wf.approvalStatus} />
                </div>
                <div className="pt-0.5">
                  <DecisionText decision={wf.agentDecision} />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Right 8 cols: Detailed Human Review Workspace */}
      <section className="xl:col-span-8 rounded-xl bg-[#0B101E] border border-white/[0.08] p-6 space-y-6">
        {!active ? (
          <div className="py-12 text-center text-sm text-slate-400">
            Select a workflow from the queue to review.
          </div>
        ) : (
          <>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/[0.08]">
              <div>
                <div className="text-xs font-mono text-slate-400">
                  {active.id} · {formatChannel(active.channel)} · {active.extracted.detectedLanguage}
                </div>
                <h3 className="font-display text-xl font-semibold text-white mt-1">
                  {active.customerMatch.bestMatch?.companyName || active.extracted.customerName || active.sourceLabel}
                </h3>
              </div>
              <div className="text-right">
                <div className="text-xs text-slate-400">Estimated Commitment</div>
                <div className="font-display text-2xl font-semibold text-cyan-300 tabular-nums">
                  {formatInr(active.estimatedOrderTotal)}
                </div>
              </div>
            </div>

            {/* Agent Recommendation & Reasoning */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-300">Agent Recommendation</span>
                <DecisionText decision={active.agentDecision} />
              </div>
              <p className="text-sm text-slate-200 leading-relaxed bg-[#060913] border border-white/[0.06] rounded-lg p-4">
                {active.decisionExplanation}
              </p>
            </div>

            {/* Matched Line Items Summary */}
            <div className="space-y-2">
              <div className="text-xs font-medium text-slate-300">Extracted & Matched Order Lines</div>
              <div className="overflow-x-auto border border-white/[0.08] rounded-lg">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-white/[0.08] text-xs text-slate-400 bg-[#060913]">
                      <th className="py-2.5 px-3 font-medium">SKU / Product</th>
                      <th className="py-2.5 px-3 font-medium text-right">Qty</th>
                      <th className="py-2.5 px-3 font-medium text-right">Unit Price</th>
                      <th className="py-2.5 px-3 font-medium text-right">Line Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {active.itemMatches.map((item, i) => {
                      const price = item.unitPriceProvided || item.bestMatch?.unitPrice || 0;
                      const qty = item.quantity || 0;
                      return (
                        <tr key={i}>
                          <td className="py-2.5 px-3">
                            <div className="text-white font-medium">
                              {item.bestMatch?.name || item.rawProductText}
                            </div>
                            <div className="text-xs text-slate-400">
                              Raw: "{item.rawProductText}" · {Math.round(item.bestScore * 100)}% match
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums text-slate-200">
                            {qty} {item.bestMatch?.unit || item.unit || ''}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums text-slate-300">
                            {formatInr(price)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums text-white">
                            {formatInr(price * qty)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Rules Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {active.ruleChecks.map((r) => (
                <div
                  key={r.ruleId}
                  className="p-3 rounded-lg bg-[#060913] border border-white/[0.06] space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-200">{r.ruleName}</span>
                    <RuleStatusText status={r.status} />
                  </div>
                  <p className="text-xs text-slate-400">{r.details}</p>
                </div>
              ))}
            </div>

            {/* Editable Outbound Multilingual Reply */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-slate-300">
                  Outbound Customer Reply ({active.generatedReply.language})
                </label>
                <span className="text-xs text-slate-400">
                  {active.generatedReply.sentToCustomer
                    ? `Dispatched ${active.generatedReply.sentAt?.slice(0, 16).replace('T', ' ')}`
                    : 'Not yet sent'}
                </span>
              </div>
              <textarea
                rows={4}
                value={replyDraft}
                onChange={(e) => setReplyDraft(e.target.value)}
                className="w-full px-3.5 py-3 rounded-lg bg-[#060913] border border-white/[0.08] text-sm text-white focus:outline-none focus:border-violet-500 leading-relaxed"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Supervisor Review Notes (Saved to Audit Log)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Verified credit extension with accounts team; dispatch via morning van."
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#060913] border border-white/[0.08] text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-violet-500"
              />
            </div>

            {/* Human-in-the-loop Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/[0.08]">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleDecision('Approved', true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-500 text-white disabled:opacity-50 whitespace-nowrap"
                >
                  {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                  <span>Approve, Reserve Stock & Send Reply</span>
                </button>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleDecision('Changes Requested', false)}
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg text-xs font-medium bg-white/[0.06] hover:bg-white/[0.1] text-slate-100 border border-white/[0.1] disabled:opacity-50 whitespace-nowrap"
                >
                  <MessageSquareWarning className="w-4 h-4 text-violet-400" />
                  <span>Request Changes</span>
                </button>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleDecision('Rejected', false)}
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg text-xs font-medium bg-rose-950/50 hover:bg-rose-900/60 text-rose-200 border border-rose-500/30 disabled:opacity-50 whitespace-nowrap"
                >
                  <XCircle className="w-4 h-4" />
                  <span>Reject</span>
                </button>
              </div>

              {!active.generatedReply.sentToCustomer && active.agentDecision === 'Needs Clarification' && (
                <button
                  type="button"
                  onClick={() => onSendReply(active.id)}
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg text-xs font-medium bg-violet-600 hover:bg-violet-500 text-white whitespace-nowrap"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send Clarification Query</span>
                </button>
              )}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
