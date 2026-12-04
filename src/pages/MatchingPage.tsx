import { Cpu, Loader2, Search } from 'lucide-react';
import { useState } from 'react';
import {
  BusinessPolicies,
  CustomerMatchResult,
  MatchedItemResult,
} from '../types/vynera';

interface MatchingPageProps {
  policies: BusinessPolicies;
  semanticEngineMode: string;
}

const SAMPLE_QUERIES: Array<{ label: string; query: string; target: 'product' | 'customer'; unitHint?: string }> = [
  { label: 'Sarson tel 15L', query: 'sarson tel 15 litre', target: 'product', unitHint: 'tin' },
  { label: 'Ambiguous: Fortune tel', query: 'Fortune tel', target: 'product', unitHint: 'tin' },
  { label: 'Ambiguous: India Gate chawal', query: 'India Gate chawal', target: 'product', unitHint: 'pkt' },
  { label: 'Misspelled: Ashirwad aata', query: 'ashirwad aata 10 kilo', target: 'product', unitHint: 'bag' },
  { label: 'Alias: Sharma ji Jaipur', query: 'Sharma ji Jaipur', target: 'customer' },
  { label: 'Alias: Mahaveer Blr', query: 'Mahaveer Bengaluru', target: 'customer' },
];

export function MatchingPage({ policies, semanticEngineMode }: MatchingPageProps) {
  const [target, setTarget] = useState<'product' | 'customer'>('product');
  const [query, setQuery] = useState('Fortune tel');
  const [unitHint, setUnitHint] = useState('tin');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [engineUsed, setEngineUsed] = useState<string | null>(null);
  const [productResult, setProductResult] = useState<MatchedItemResult | null>(null);
  const [customerResult, setCustomerResult] = useState<CustomerMatchResult | null>(null);

  const runSearch = async (
    q = query,
    t = target,
    u = unitHint
  ) => {
    if (!q.trim()) return;
    setLoading(true);
    setError(null);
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
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Query failed');
    } finally {
      setLoading(false);
    }
  };

  const activeCandidates =
    target === 'customer'
      ? customerResult?.candidates || []
      : productResult?.candidates || [];

  const isAmbiguous =
    target === 'customer' ? customerResult?.isAmbiguous : productResult?.isAmbiguous;

  const explanation =
    target === 'customer' ? customerResult?.explanation : productResult?.explanation;

  return (
    <div className="space-y-6">
      {/* Architecture Summary */}
      <section className="rounded-xl bg-[#0B101E] border border-white/[0.08] p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-3xl">
            <div className="inline-flex items-center gap-2 text-xs text-cyan-400 font-medium">
              <Cpu className="w-4 h-4" />
              <span>Active Engine: {semanticEngineMode}</span>
            </div>
            <h2 className="font-display text-lg font-semibold text-white">
              Multi-Space Semantic Entity Resolution & Ambiguity Guardrail
            </h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              Combines dense vector similarity (50–52% weight), bilingual Hindi/Hinglish/English lexical trigram matching (30–33% weight), and structured pack-size/location attribute alignment (15–20% weight). When the top-2 gap drops below {Math.round(policies.ambiguityMarginThreshold * 100)}%, Vynera asks for clarification instead of guessing.
            </p>
          </div>
          <div className="text-xs text-slate-400 font-mono shrink-0">
            <div>Confidence Min: {Math.round(policies.semanticConfidenceThreshold * 100)}%</div>
            <div>Ambiguity Margin: {Math.round(policies.ambiguityMarginThreshold * 100)}%</div>
          </div>
        </div>
      </section>

      {/* Interactive Query Tester */}
      <section className="rounded-xl bg-[#0B101E] border border-white/[0.08] p-6 space-y-5">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="flex p-1 rounded-lg bg-[#060913] border border-white/[0.08] shrink-0">
            <button
              type="button"
              onClick={() => setTarget('product')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                target === 'product'
                  ? 'bg-violet-600/25 text-white border border-violet-500/40'
                  : 'text-slate-400 hover:text-white border border-transparent'
              }`}
            >
              Product Catalogue
            </button>
            <button
              type="button"
              onClick={() => setTarget('customer')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                target === 'customer'
                  ? 'bg-violet-600/25 text-white border border-violet-500/40'
                  : 'text-slate-400 hover:text-white border border-transparent'
              }`}
            >
              Customer Directory
            </button>
          </div>

          <div className="flex-1 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && runSearch()}
              placeholder="Type informal Hindi, Hinglish, or misspelled reference..."
              className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#060913] border border-white/[0.08] text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-violet-500"
            />
          </div>

          {target === 'product' && (
            <input
              type="text"
              value={unitHint}
              onChange={(e) => setUnitHint(e.target.value)}
              placeholder="Unit (tin, bag)"
              className="w-32 px-3 py-2.5 rounded-lg bg-[#060913] border border-white/[0.08] text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-violet-500"
            />
          )}

          <button
            type="button"
            disabled={loading}
            onClick={() => runSearch()}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-xs font-medium bg-gradient-to-r from-violet-600 to-cyan-600 text-white disabled:opacity-50 whitespace-nowrap"
          >
            {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>Run Semantic Query</span>
          </button>
        </div>

        {/* Preset Messy Queries */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-400">Try queries:</span>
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
              className="px-2.5 py-1 rounded-md text-xs bg-white/[0.04] hover:bg-white/[0.09] text-slate-300 border border-white/[0.08] transition-colors"
            >
              {sq.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="rounded-lg bg-rose-950/40 border border-rose-500/40 p-3 text-xs text-rose-300">
            {error}
          </div>
        )}

        {(productResult || customerResult) && (
          <div className="space-y-4 pt-2 border-t border-white/[0.08]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="text-sm font-medium text-white">
                {explanation}
              </div>
              <div className="text-xs font-mono text-slate-400 shrink-0">
                {isAmbiguous ? 'Ambiguity Triggered' : 'Resolved Cleanly'} · {engineUsed}
              </div>
            </div>

            {productResult?.clarificationQuestion && (
              <div className="rounded-lg bg-violet-950/30 border border-violet-500/40 p-3.5 text-xs text-violet-200">
                Clarification Question Generated: {productResult.clarificationQuestion}
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/[0.08] text-xs text-slate-400">
                    <th className="py-2.5 px-3 font-medium">Rank & Candidate</th>
                    <th className="py-2.5 px-3 font-medium text-right">Combined</th>
                    <th className="py-2.5 px-3 font-medium text-right">Vector Space</th>
                    <th className="py-2.5 px-3 font-medium text-right">Lexical/Alias</th>
                    <th className="py-2.5 px-3 font-medium text-right">Attribute</th>
                    <th className="py-2.5 px-3 font-medium">Match Rationale</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] text-sm">
                  {activeCandidates.map((cand, i) => (
                    <tr key={cand.id}>
                      <td className="py-3 px-3">
                        <div className="font-medium text-white">
                          0{i + 1}. {cand.label}
                        </div>
                        <div className="text-xs text-slate-400 font-mono">{cand.sublabel}</div>
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs font-semibold text-cyan-300 tabular-nums">
                        {Math.round(cand.score * 100)}%
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs text-slate-300 tabular-nums">
                        {Math.round(cand.vectorScore * 100)}%
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs text-slate-300 tabular-nums">
                        {Math.round(cand.lexicalScore * 100)}%
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs text-slate-300 tabular-nums">
                        {Math.round(cand.attributeScore * 100)}%
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-400">
                        {cand.explanation}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
