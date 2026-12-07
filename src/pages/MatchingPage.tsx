import { motion } from 'motion/react';
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Layers,
  Loader2,
  Search,
  Sparkles,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  BusinessPolicies,
  CustomerMatchResult,
  MatchedItemResult,
} from '../types/vynera';

interface MatchingPageProps {
  policies: BusinessPolicies;
  semanticEngineMode: string;
}

const SAMPLE_QUERIES: Array<{
  label: string;
  query: string;
  target: 'product' | 'customer';
  unitHint?: string;
}> = [
  { label: 'Sarson tel 15L', query: 'sarson tel 15 litre', target: 'product', unitHint: 'tin' },
  { label: 'Ambiguous: Fortune tel', query: 'Fortune tel', target: 'product', unitHint: 'tin' },
  { label: 'Ambiguous: India Gate chawal', query: 'India Gate chawal', target: 'product', unitHint: 'pkt' },
  { label: 'Misspelled: Ashirwad aata', query: 'ashirwad aata 10 kilo', target: 'product', unitHint: 'bag' },
  { label: 'Alias: Sharma ji Jaipur', query: 'Sharma ji Jaipur', target: 'customer' },
  { label: 'Alias: Mahaveer Blr', query: 'Mahaveer Bengaluru', target: 'customer' },
];

const PIPELINE_STEPS = [
  { step: '01', label: 'Query Normalization', sub: 'Tokenize Hinglish & numerals' },
  { step: '02', label: 'Dense Vector Space', sub: '50–52% semantic weight' },
  { step: '03', label: 'Lexical & Alias Space', sub: '30–33% bilingual trigram' },
  { step: '04', label: 'Attribute Alignment', sub: '15–20% pack/unit/city' },
  { step: '05', label: 'Ambiguity Margin Gate', sub: 'Top-1 vs Top-2 gap check' },
];

export function MatchingPage({ policies, semanticEngineMode }: MatchingPageProps) {
  const [target, setTarget] = useState<'product' | 'customer'>('product');
  const [query, setQuery] = useState('Fortune tel');
  const [unitHint, setUnitHint] = useState('tin');
  const [loading, setLoading] = useState(false);
  const [pipelineStage, setPipelineStage] = useState(5);
  const [error, setError] = useState<string | null>(null);
  const [engineUsed, setEngineUsed] = useState<string | null>(null);
  const [productResult, setProductResult] = useState<MatchedItemResult | null>(null);
  const [customerResult, setCustomerResult] = useState<CustomerMatchResult | null>(null);

  const runSearch = async (q = query, t = target, u = unitHint) => {
    if (!q.trim()) return;
    setLoading(true);
    setError(null);
    setPipelineStage(1);

    const stageTimer = window.setInterval(() => {
      setPipelineStage((prev) => (prev < 4 ? prev + 1 : prev));
    }, 140);

    try {
      const res = await fetch('/api/semantic/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q, target: t, unitHint: u || undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Semantic query failed');
      setEngineUsed(data.engineUsed);
      if (t === 'customer') {
        setCustomerResult(data.match);
        setProductResult(null);
      } else {
        setProductResult(data.match);
        setCustomerResult(null);
      }
      setPipelineStage(5);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Query failed');
    } finally {
      window.clearInterval(stageTimer);
      setLoading(false);
    }
  };

  useEffect(() => {
    runSearch('Fortune tel', 'product', 'tin');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activeCandidates =
    target === 'customer'
      ? customerResult?.candidates || []
      : productResult?.candidates || [];

  const isAmbiguous =
    target === 'customer' ? customerResult?.isAmbiguous : productResult?.isAmbiguous;

  const explanation =
    target === 'customer' ? customerResult?.explanation : productResult?.explanation;

  const topCandidate = activeCandidates[0] || null;
  const runnerUp = activeCandidates[1] || null;
  const marginGap =
    topCandidate && runnerUp ? Math.max(0, topCandidate.score - runnerUp.score) : null;

  return (
    <div className="space-y-6">
      {/* Architecture Header + Animated Processing Pipeline */}
      <section className="vynera-surface-elevated rounded-2xl p-6 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-3xl">
            <div className="inline-flex items-center gap-2 text-xs font-mono text-[#c4f000]">
              <Cpu className="w-4 h-4" />
              <span>ACTIVE ENGINE: {semanticEngineMode}</span>
            </div>
            <h2 className="font-display text-2xl font-semibold text-[#f5f0e6]">
              Superlinked SIE Multi-Space Semantic Workspace
            </h2>
            <p className="text-xs text-[#9a958a] leading-relaxed">
              Combines dense vector similarity, bilingual Hindi/Hinglish/English lexical trigram matching, and structured pack-size or city attribute alignment. If the top-2 margin drops below{' '}
              <span className="font-mono text-[#f5f0e6]">
                {Math.round(policies.ambiguityMarginThreshold * 100)}%
              </span>
              , Vynera triggers clarification instead of guessing.
            </p>
          </div>

          <div className="flex sm:flex-col gap-3 shrink-0 font-mono text-xs bg-[#050a08] border border-[rgba(245,240,230,0.08)] rounded-xl px-4 py-3">
            <div className="flex items-center justify-between gap-4">
              <span className="text-[#8a9a7a]">Min Confidence</span>
              <span className="text-[#c4f000]">
                {Math.round(policies.semanticConfidenceThreshold * 100)}%
              </span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-[#8a9a7a]">Ambiguity Margin</span>
              <span className="text-[#e8a800]">
                {Math.round(policies.ambiguityMarginThreshold * 100)}%
              </span>
            </div>
          </div>
        </div>

        {/* Animated 5-Stage Pipeline */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {PIPELINE_STEPS.map((st, idx) => {
            const active = pipelineStage >= idx + 1;
            const running = loading && pipelineStage === idx + 1;
            return (
              <div
                key={st.step}
                className={`p-3.5 rounded-xl border transition-all duration-200 ${
                  active
                    ? 'bg-[#c4f000]/10 border-[#c4f000]/35'
                    : 'bg-[#050a08] border-[rgba(245,240,230,0.07)] opacity-60'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-mono text-[10px] text-[#c4f000]">{st.step}</span>
                  {running ? (
                    <Loader2 className="w-3.5 h-3.5 text-[#c4f000] animate-spin" />
                  ) : active ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#c4f000]" />
                  ) : null}
                </div>
                <div className="text-xs font-medium text-[#f5f0e6]">{st.label}</div>
                <div className="text-[10px] text-[#8a9a7a] mt-0.5">{st.sub}</div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Interactive Query Workbench */}
      <section className="vynera-surface rounded-2xl p-6 space-y-5">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="flex p-1 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.08)] shrink-0">
            <button
              type="button"
              onClick={() => setTarget('product')}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                target === 'product'
                  ? 'bg-[#c4f000] text-[#050a08] font-semibold'
                  : 'text-[#9a958a] hover:text-[#f5f0e6]'
              }`}
            >
              Product Catalogue
            </button>
            <button
              type="button"
              onClick={() => setTarget('customer')}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                target === 'customer'
                  ? 'bg-[#c4f000] text-[#050a08] font-semibold'
                  : 'text-[#9a958a] hover:text-[#f5f0e6]'
              }`}
            >
              Customer Directory
            </button>
          </div>

          <div className="flex-1 relative">
            <Search className="w-4 h-4 text-[#8a9a7a] absolute left-3.5 top-3 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && runSearch()}
              placeholder="Type informal Hindi, Hinglish, or misspelled reference..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.1)] text-sm text-[#f5f0e6] placeholder:text-[#6a6560] focus:outline-none focus:border-[#c4f000]/50"
            />
          </div>

          {target === 'product' && (
            <input
              type="text"
              value={unitHint}
              onChange={(e) => setUnitHint(e.target.value)}
              placeholder="Unit (tin, bag)"
              className="w-32 px-3 py-2.5 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.1)] text-sm text-[#f5f0e6] placeholder:text-[#6a6560] focus:outline-none focus:border-[#c4f000]/50"
            />
          )}

          <button
            type="button"
            disabled={loading}
            onClick={() => runSearch()}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold bg-[#c4f000] hover:bg-[#b2dc00] text-[#050a08] disabled:opacity-50 whitespace-nowrap"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            <span>Run SIE Query</span>
          </button>
        </div>

        {/* Preset Queries */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-mono uppercase tracking-wider text-[#8a9a7a]">
            Presets:
          </span>
          {SAMPLE_QUERIES.map((sq) => (
            <button
              key={sq.label}
              type="button"
              onClick={() => {
                setTarget(sq.target);
                setQuery(sq.query);
                setUnitHint(sq.unitHint || '');
                runSearch(sq.query, sq.target, sq.unitHint || '');
              }}
              className="px-2.5 py-1 rounded-lg text-xs bg-[#050a08] hover:border-[#c4f000]/40 text-[#d4cfcc] border border-[rgba(245,240,230,0.08)] transition-colors"
            >
              {sq.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="rounded-xl bg-[#c44400]/15 border border-[#c44400]/40 p-3.5 text-xs text-[#f5f0e6]">
            {error}
          </div>
        )}

        {/* Matching Results */}
        {(productResult || customerResult) && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-5 pt-4 border-t border-[rgba(245,240,230,0.08)]"
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 p-4 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.08)]">
              <div className="flex items-start gap-3">
                {isAmbiguous ? (
                  <AlertTriangle className="w-5 h-5 text-[#e8a800] shrink-0 mt-0.5" />
                ) : (
                  <CheckCircle2 className="w-5 h-5 text-[#c4f000] shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="text-sm font-medium text-[#f5f0e6]">{explanation}</div>
                  <div className="text-[11px] font-mono text-[#8a9a7a] mt-1">
                    Engine: {engineUsed} ·{' '}
                    {marginGap !== null
                      ? `Top-1 vs Top-2 Margin: ${Math.round(marginGap * 100)}%`
                      : 'Single Candidate'}
                  </div>
                </div>
              </div>

              <span
                className={`px-3 py-1 rounded-full text-[11px] font-mono border shrink-0 ${
                  isAmbiguous
                    ? 'bg-[#e8a800]/12 border-[#e8a800]/30 text-[#e8a800]'
                    : 'bg-[#c4f000]/12 border-[#c4f000]/30 text-[#c4f000]'
                }`}
              >
                {isAmbiguous ? 'Ambiguity Guardrail Triggered' : 'Resolved Cleanly'}
              </span>
            </div>

            {productResult?.clarificationQuestion && (
              <div className="rounded-xl bg-[#e8a800]/10 border border-[#e8a800]/30 p-4 text-xs text-[#f5f0e6]">
                <span className="font-mono text-[#e8a800] mr-2">CLARIFICATION PROMPT:</span>
                {productResult.clarificationQuestion}
              </div>
            )}

            {/* Candidate Cards with Multi-Space Score Bars */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#8a9a7a]">
                <Layers className="w-3.5 h-3.5 text-[#c4f000]" />
                <span>Ranked Semantic Candidates ({activeCandidates.length})</span>
              </div>

              <div className="grid gap-3">
                {activeCandidates.map((cand, i) => {
                  const combinedPct = Math.round(cand.score * 100);
                  const vecPct = Math.round(cand.vectorScore * 100);
                  const lexPct = Math.round(cand.lexicalScore * 100);
                  const attrPct = Math.round(cand.attributeScore * 100);

                  return (
                    <div
                      key={cand.id}
                      className={`p-4 rounded-xl border transition-colors ${
                        i === 0
                          ? 'bg-[#0a120d] border-[#c4f000]/30'
                          : 'bg-[#050a08] border-[rgba(245,240,230,0.08)]'
                      }`}
                    >
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2.5 flex-wrap">
                            <span className="font-mono text-xs px-2 py-0.5 rounded bg-[rgba(245,240,230,0.06)] text-[#c4f000]">
                              #0{i + 1}
                            </span>
                            <span className="text-sm font-semibold text-[#f5f0e6]">
                              {cand.label}
                            </span>
                            {cand.matchedAlias && (
                              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#8a9a7a]/15 text-[#d4cfcc]">
                                alias: "{cand.matchedAlias}"
                              </span>
                            )}
                          </div>
                          <div className="text-xs font-mono text-[#8a9a7a]">{cand.sublabel}</div>
                          <p className="text-xs text-[#9a958a] pt-1">{cand.explanation}</p>
                        </div>

                        <div className="grid grid-cols-4 gap-3 shrink-0 lg:w-[360px]">
                          {[
                            { label: 'Combined', val: combinedPct, accent: true },
                            { label: 'Vector', val: vecPct, accent: false },
                            { label: 'Lexical', val: lexPct, accent: false },
                            { label: 'Attribute', val: attrPct, accent: false },
                          ].map((metric) => (
                            <div key={metric.label} className="space-y-1">
                              <div className="flex items-center justify-between text-[10px] font-mono">
                                <span className="text-[#8a9a7a]">{metric.label}</span>
                                <span
                                  className={
                                    metric.accent ? 'text-[#c4f000] font-semibold' : 'text-[#d4cfcc]'
                                  }
                                >
                                  {metric.val}%
                                </span>
                              </div>
                              <div className="h-1.5 rounded-full bg-[rgba(245,240,230,0.08)] overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${
                                    metric.accent ? 'bg-[#c4f000]' : 'bg-[#8a9a7a]'
                                  }`}
                                  style={{ width: `${Math.min(100, metric.val)}%` }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </section>
    </div>
  );
}
