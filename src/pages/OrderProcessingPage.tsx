import {
  Check,
  Code2,
  Copy,
  HelpCircle,
  Loader2,
  Send,
} from 'lucide-react';
import { useState } from 'react';
import {
  ApprovalText,
  DecisionText,
  formatChannel,
  formatInr,
  RuleStatusText,
} from '../components/StatusText';
import { NavPageId } from '../components/Sidebar';
import { OrderWorkflowRecord } from '../types/vynera';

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

export function OrderProcessingPage({
  workflows,
  selectedWorkflowId,
  onSelectWorkflow,
  onClarifyWorkflow,
  onNavigate,
}: OrderProcessingPageProps) {
  const active =
    workflows.find((w) => w.id === selectedWorkflowId) || workflows[0] || null;

  const [showJson, setShowJson] = useState(false);
  const [copiedJson, setCopiedJson] = useState(false);
  const [clarifyNote, setClarifyNote] = useState('');
  const [selectedProducts, setSelectedProducts] = useState<Record<string, string>>({});
  const [isClarifying, setIsClarifying] = useState(false);

  if (!active) {
    return (
      <div className="rounded-xl bg-[#0B101E] border border-white/[0.08] p-10 text-center space-y-3">
        <h2 className="font-display text-lg font-semibold text-white">
          No workflows processed yet
        </h2>
        <p className="text-sm text-slate-400">
          Submit a WhatsApp text, voice recording, or photo in the Intelligent Inbox.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('inbox')}
          className="px-4 py-2 rounded-lg text-xs font-medium bg-violet-600 text-white"
        >
          Go to Inbox
        </button>
      </div>
    );
  }

  const handleCopyJson = () => {
    navigator.clipboard.writeText(JSON.stringify(active, null, 2));
    setCopiedJson(true);
    setTimeout(() => setCopiedJson(false), 1800);
  };

  const handleClarifySubmit = async () => {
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

  return (
    <div className="space-y-6">
      {/* Workflow Selector Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl bg-[#0B101E] border border-white/[0.08] p-4">
        <div className="flex items-center gap-3 flex-wrap">
          <label className="text-xs text-slate-400">Active Workflow:</label>
          <select
            value={active.id}
            onChange={(e) => {
              onSelectWorkflow(e.target.value);
              setSelectedProducts({});
            }}
            className="px-3 py-1.5 rounded-lg bg-[#060913] border border-white/[0.1] text-sm text-white focus:outline-none focus:border-violet-500"
          >
            {workflows.map((wf) => (
              <option key={wf.id} value={wf.id}>
                {wf.id} — {wf.customerMatch.bestMatch?.companyName || wf.sourceLabel} ({wf.agentDecision})
              </option>
            ))}
          </select>
          <DecisionText decision={active.agentDecision} />
          <span className="text-xs text-slate-500">·</span>
          <ApprovalText status={active.approvalStatus} />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowJson(!showJson)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white/[0.05] hover:bg-white/[0.09] text-slate-200 border border-white/[0.08]"
          >
            <Code2 className="w-3.5 h-3.5 text-cyan-400" />
            <span>{showJson ? 'Hide JSON' : 'Structured JSON'}</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('approvals')}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium bg-gradient-to-r from-violet-600 to-cyan-600 text-white"
          >
            <span>Open in Approval Center</span>
          </button>
        </div>
      </div>

      {showJson && (
        <section className="rounded-xl bg-[#070B16] border border-cyan-500/30 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-xs font-mono text-cyan-300">
              Structured Output Record · {active.id}
            </div>
            <button
              type="button"
              onClick={handleCopyJson}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded text-xs bg-white/[0.06] text-slate-200 hover:bg-white/[0.1]"
            >
              {copiedJson ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedJson ? 'Copied' : 'Copy JSON'}</span>
            </button>
          </div>
          <pre className="text-xs font-mono text-slate-300 overflow-x-auto max-h-96 leading-relaxed">
            {JSON.stringify(active, null, 2)}
          </pre>
        </section>
      )}

      {/* Clarification Loop Panel when Ambiguous */}
      {active.agentDecision === 'Needs Clarification' && (
        <section className="rounded-xl bg-violet-950/25 border border-violet-500/40 p-5 space-y-4">
          <div className="flex items-start gap-3">
            <HelpCircle className="w-5 h-5 text-violet-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h3 className="font-display text-base font-semibold text-white">
                Clarification Required Before Commitment
              </h3>
              <p className="text-xs text-slate-300">
                {active.decisionExplanation}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {active.itemMatches.map((item, idx) =>
              item.needsClarification ? (
                <div
                  key={`${item.rawProductText}-${idx}`}
                  className="rounded-lg bg-[#060913]/80 border border-white/[0.08] p-3.5 space-y-2"
                >
                  <div className="text-xs text-slate-300">
                    Ambiguous phrase: <span className="font-medium text-white">"{item.rawProductText}"</span>
                    {item.clarificationQuestion && (
                      <span className="text-violet-300 ml-2">— {item.clarificationQuestion}</span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {item.candidates.slice(0, 3).map((cand) => {
                      const chosen = selectedProducts[String(idx)] === cand.id;
                      return (
                        <button
                          key={cand.id}
                          type="button"
                          onClick={() =>
                            setSelectedProducts((prev) => ({ ...prev, [String(idx)]: cand.id }))
                          }
                          className={`px-3 py-1.5 rounded-lg text-xs border transition-colors ${
                            chosen
                              ? 'bg-violet-600 text-white border-violet-400'
                              : 'bg-white/[0.04] text-slate-200 border-white/[0.1] hover:border-violet-400/50'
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
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={clarifyNote}
              onChange={(e) => setClarifyNote(e.target.value)}
              placeholder="Or type customer's clarification reply (e.g. 'Mustard oil 15L bhejo aur 5kg rice')"
              className="flex-1 px-3.5 py-2 rounded-lg bg-[#060913] border border-white/[0.1] text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-violet-500"
            />
            <button
              type="button"
              disabled={
                isClarifying ||
                (!clarifyNote.trim() && Object.keys(selectedProducts).length === 0)
              }
              onClick={handleClarifySubmit}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-medium bg-violet-600 hover:bg-violet-500 text-white disabled:opacity-50 whitespace-nowrap"
            >
              {isClarifying ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
              <span>Apply Clarification & Re-Evaluate</span>
            </button>
          </div>
        </section>
      )}

      {/* Stage 1 & Stage 2: Raw Input + Multimodal Extraction */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-xl bg-[#0B101E] border border-white/[0.08] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-semibold text-white">
              01. Original Input & Transcription
            </h3>
            <span className="text-xs text-slate-400">
              {formatChannel(active.channel)} · {active.extracted.detectedLanguage}
            </span>
          </div>

          {active.mediaUrl && active.mediaMimeType?.startsWith('image/') && (
            <div className="rounded-lg overflow-hidden border border-white/[0.08] bg-[#060913] max-h-64 flex items-center justify-center">
              <img
                src={active.mediaUrl}
                alt="Original order photograph"
                referrerPolicy="no-referrer"
                className="max-h-64 object-contain"
              />
            </div>
          )}

          {active.mediaUrl && active.mediaMimeType?.startsWith('audio/') && (
            <audio controls src={active.mediaUrl} className="w-full" />
          )}

          <div className="rounded-lg bg-[#060913] border border-white/[0.06] p-4 text-sm text-slate-200 leading-relaxed whitespace-pre-wrap">
            {active.extracted.transcriptionOrOcrText}
          </div>

          <div className="text-xs text-slate-400 font-mono">
            AI Model: {active.aiModelUsed} · Semantic Engine: {active.semanticEngineUsed}
          </div>
        </section>

        <section className="rounded-xl bg-[#0B101E] border border-white/[0.08] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-semibold text-white">
              02. Extracted Structured Fields
            </h3>
            <span className="text-xs font-mono text-cyan-300 tabular-nums">
              {Math.round(active.extracted.extractionConfidence * 100)}% OCR/NLP confidence
            </span>
          </div>

          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
            <div>
              <dt className="text-xs text-slate-400">Customer Mentioned</dt>
              <dd className="text-white font-medium mt-0.5">
                {active.extracted.customerName || 'Not provided'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-400">Delivery Location</dt>
              <dd className="text-white font-medium mt-0.5">
                {active.extracted.deliveryLocation || 'Not provided'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-400">Requested Date</dt>
              <dd className="text-white font-medium mt-0.5">
                {active.extracted.deliveryDate || 'Not provided'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-400">Payment Terms</dt>
              <dd className="text-white font-medium mt-0.5">
                {active.extracted.paymentTerms || 'Standard terms'}
              </dd>
            </div>
          </dl>

          {active.extracted.additionalInstructions && (
            <div className="text-xs text-slate-300 pt-2 border-t border-white/[0.06]">
              Notes: {active.extracted.additionalInstructions}
            </div>
          )}

          {active.extracted.missingFields.length > 0 && (
            <div className="text-xs text-amber-300 pt-2 border-t border-white/[0.06]">
              Unmentioned fields (never hallucinated): {active.extracted.missingFields.join(', ')}
            </div>
          )}
        </section>
      </div>

      {/* Stage 3: Semantic Entity Matching */}
      <section className="rounded-xl bg-[#0B101E] border border-white/[0.08] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h3 className="font-display text-base font-semibold text-white">
            03. Semantic Entity Matching (Customer & Catalogue SKUs)
          </h3>
          <span className="text-xs text-slate-400">
            Customer Match: {active.customerMatch.bestMatch?.companyName || 'Unresolved'} (
            {Math.round(active.customerMatch.bestScore * 100)}%)
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.08] text-xs text-slate-400">
                <th className="py-2.5 px-3 font-medium">Raw Input Phrase</th>
                <th className="py-2.5 px-3 font-medium">Qty</th>
                <th className="py-2.5 px-3 font-medium">Matched Catalogue SKU</th>
                <th className="py-2.5 px-3 font-medium text-right">Score</th>
                <th className="py-2.5 px-3 font-medium text-right">Margin Gap</th>
                <th className="py-2.5 px-3 font-medium">Explanation & Alternatives</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-sm">
              {active.itemMatches.map((item, idx) => (
                <tr key={`${item.rawProductText}-${idx}`}>
                  <td className="py-3 px-3 text-white font-medium">
                    {item.rawProductText}
                  </td>
                  <td className="py-3 px-3 font-mono text-xs text-slate-200 tabular-nums whitespace-nowrap">
                    {item.quantity ?? '?'} {item.unit || item.bestMatch?.unit || ''}
                  </td>
                  <td className="py-3 px-3">
                    {item.bestMatch ? (
                      <div>
                        <div className="text-white font-medium">{item.bestMatch.name}</div>
                        <div className="text-xs font-mono text-slate-400">
                          {item.bestMatch.sku} · {formatInr(item.bestMatch.unitPrice)}/{item.bestMatch.unit}
                        </div>
                      </div>
                    ) : (
                      <span className="text-xs text-rose-400">Unmatched</span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-xs tabular-nums">
                    <span className={item.isAmbiguous ? 'text-amber-300' : 'text-emerald-400'}>
                      {Math.round(item.bestScore * 100)}%
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-xs text-slate-300 tabular-nums">
                    {Math.round(item.ambiguityGap * 100)}%
                  </td>
                  <td className="py-3 px-3 text-xs text-slate-400 max-w-md">
                    <div>{item.explanation}</div>
                    {item.candidates.length > 1 && (
                      <div className="text-slate-500 mt-1">
                        Runner-up: {item.candidates[1].label} ({Math.round(item.candidates[1].score * 100)}%)
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Stage 4 & Stage 5: Business Rules + Drafted Multilingual Reply */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-xl bg-[#0B101E] border border-white/[0.08] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-semibold text-white">
              04. Business Rules Validation
            </h3>
            <span className="font-mono text-xs text-white tabular-nums">
              Est. {formatInr(active.estimatedOrderTotal)}
            </span>
          </div>

          <div className="divide-y divide-white/[0.06]">
            {active.ruleChecks.map((rule) => (
              <div key={rule.ruleId} className="py-3 first:pt-0 last:pb-0 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-white">{rule.ruleName}</span>
                  <div className="flex items-center gap-3 shrink-0">
                    {rule.metricValue && (
                      <span className="font-mono text-xs text-slate-400 tabular-nums">
                        {rule.metricValue}
                      </span>
                    )}
                    <RuleStatusText status={rule.status} />
                  </div>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">{rule.details}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-xl bg-[#0B101E] border border-white/[0.08] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-semibold text-white">
              05. Multilingual Reply Draft ({active.generatedReply.language})
            </h3>
            <span className="text-xs text-slate-400">
              {active.generatedReply.sentToCustomer ? 'Sent to Customer' : 'Awaiting Approval'}
            </span>
          </div>

          <div className="rounded-lg bg-[#060913] border border-white/[0.06] p-4 text-sm text-slate-100 leading-relaxed">
            {active.generatedReply.body}
          </div>

          <div className="space-y-1 pt-1">
            <div className="text-xs font-medium text-slate-300">Safety & Policy Validation:</div>
            <ul className="space-y-1 text-xs text-slate-400">
              {active.generatedReply.safetyNotes.map((note, i) => (
                <li key={i}>· {note}</li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
}
