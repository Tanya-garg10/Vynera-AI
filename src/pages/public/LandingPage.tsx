import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  Boxes,
  Check,
  CheckCircle2,
  Cpu,
  Database,
  FileText,
  Globe,
  HelpCircle,
  Image as ImageIcon,
  Lock,
  Menu,
  MessageSquare,
  Mic,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BrandMark } from '../../components/BrandMark';
import { DEFAULT_DEMO_SESSION, saveOperatorSession } from '../../utils/session';

interface HeroPreviewPreset {
  id: string;
  label: string;
  channel: string;
  language: string;
  Icon: typeof MessageSquare;
  rawInput: string;
  customer: string;
  items: Array<{ raw: string; matched: string; score: string; qty: string }>;
  ruleNote: string;
  decision: string;
}

const HERO_PRESETS: HeroPreviewPreset[] = [
  {
    id: 'whatsapp',
    label: 'WhatsApp Hinglish',
    channel: 'WhatsApp Text',
    language: 'Hinglish',
    Icon: MessageSquare,
    rawInput:
      'Bhaiya Sharma Kirana Jaipur bol raha hun — 20 bag Tata namak 1kg aur 10 bori Aashirvaad atta 10kg kal subah bhej dena.',
    customer: 'Sharma Kirana & General Store · Jaipur (96%)',
    items: [
      { raw: 'Tata namak 1kg', matched: 'SKU-TS-1KG · Tata Iodized Salt', score: '95%', qty: '20 bag' },
      { raw: 'Aashirvaad atta 10kg', matched: 'SKU-AA-10KG · Aashirvaad Atta', score: '93%', qty: '10 bag' },
    ],
    ruleNote: 'Credit ₹48k / ₹2.5L OK · Overdue 4d OK · Stock Free OK',
    decision: 'Pending Human Approval · ₹4,580',
  },
  {
    id: 'voice',
    label: 'Voice Memo',
    channel: 'Voice Note (Hindi)',
    language: 'Hindi',
    Icon: Mic,
    rawInput:
      '"Namaste, Mahaveer Bengaluru se Rajesh. 4 tin Fortune kachi ghani sarson tel 15 litre aur 6 box MDH deggi mirch bhejwa do."',
    customer: 'Mahaveer Trading Co. · Bengaluru (94%)',
    items: [
      { raw: 'sarson tel 15 litre', matched: 'SKU-FM-15L · Fortune Kachi Ghani', score: '94%', qty: '4 tin' },
      { raw: 'MDH deggi mirch', matched: 'SKU-MD-500G · MDH Deggi Mirch', score: '91%', qty: '6 box' },
    ],
    ruleNote: 'Platinum Tier · Overdue 0d · Bay B-03 Stock Verified',
    decision: 'Pending Human Approval · ₹11,310',
  },
  {
    id: 'slip',
    label: 'Handwritten Slip',
    channel: 'Order Photo (OCR)',
    language: 'Mixed',
    Icon: ImageIcon,
    rawInput:
      '[Shop-counter slip photo] "Annapurna Pune: Fortune tel - 5 tin, India Gate chawal - 10 pkt"',
    customer: 'Annapurna Provision Mart · Pune (92%)',
    items: [
      { raw: 'Fortune tel', matched: 'Ambiguous: Kachi Ghani vs Sunlite (gap 3%)', score: '79%', qty: '5 tin' },
      { raw: 'India Gate chawal', matched: 'Ambiguous: Classic 5kg vs Rozana 25kg', score: '77%', qty: '10 pkt' },
    ],
    ruleNote: 'Ambiguity Guardrail Triggered (<6.5% gap)',
    decision: 'Needs Clarification · Asks Buyer',
  },
  {
    id: 'pdf',
    label: 'PDF Purchase Order',
    channel: 'PDF Invoice',
    language: 'English',
    Icon: FileText,
    rawInput:
      '[PO-8841.pdf] Gupta Wholesalers Delhi — 6 sacks Toor Dal 30kg + 15 boxes Everest Haldi 500g. Net 15 Days.',
    customer: 'Gupta Wholesalers & Supply · Delhi (97%)',
    items: [
      { raw: 'Toor Dal 30kg', matched: 'SKU-TD-30KG · Unpolished Toor Dal', score: '96%', qty: '6 sack' },
      { raw: 'Everest Haldi 500g', matched: 'SKU-EV-500G · Everest Haldi', score: '95%', qty: '15 box' },
    ],
    ruleNote: 'FAIL: Overdue 38d (>25d policy limit) · Near Credit Ceiling',
    decision: 'On Hold · Escalated to Ops Director',
  },
];

const PIPELINE_STAGES = [
  { id: 1, title: 'Multimodal Ingest', detail: 'Audio, photo OCR, PDF & Hinglish text captured' },
  { id: 2, title: 'Gemini Extraction', detail: 'Line items, quantities & buyer intent structured' },
  { id: 3, title: 'Superlinked SIE Match', detail: 'Multi-space semantic SKU & alias resolution' },
  { id: 4, title: 'Deterministic Rules', detail: 'Credit ceiling, overdue days, MOQ & stock check' },
  { id: 5, title: 'Human Approval Gate', detail: 'Monetary commitment held for operator sign-off' },
];

const USE_CASES = [
  {
    tag: 'FMCG & Kirana Distribution',
    title: 'Turn informal Hinglish WhatsApp orders into verified dispatch sheets',
    input: '"20 bag tata namak aur 10 bori gehu aata kal bhej dena — Sharma ji Jaipur"',
    outcome: 'Resolves Hindi aliases ("namak", "gehu aata"), checks ₹2.5L credit ceiling, drafts Hindi confirmation.',
    guardrail: 'Zero hallucinated quantities; flags missing pack sizes before reserving stock.',
  },
  {
    tag: 'Edible Oil & Staples Wholesale',
    title: 'Catch ambiguous variant requests before the wrong tin ships',
    input: '"Fortune tel 5 tin aur India Gate chawal 10 pkt bhejo"',
    outcome: 'Detects 3% gap between Kachi Ghani Mustard & Sunlite Sunflower oil and asks a targeted question.',
    guardrail: 'Ambiguity margin threshold prevents costly return logistics.',
  },
  {
    tag: 'Credit-Controlled B2B Supply',
    title: 'Enforce overdue & credit policies automatically on every channel',
    input: 'PDF Purchase Order from an account 38 days overdue',
    outcome: 'Places order On Hold with full overdue breakdown and escalates to Approval Center.',
    guardrail: 'AI never overrides credit blocks or reserves inventory autonomously.',
  },
];

interface DemoResultState {
  mode: 'live-api' | 'sample-preview';
  query: string;
  customerOrProduct: string;
  matchedSku?: string;
  confidence: number;
  explanation: string;
  isAmbiguous: boolean;
  clarificationQuestion?: string | null;
  engineLabel: string;
}

export function LandingPage() {
  const navigate = useNavigate();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Hero animated workflow preview
  const [selectedPresetIdx, setSelectedPresetIdx] = useState(0);
  const [pipelineStep, setPipelineStep] = useState(5);
  const [isAnimatingPreview, setIsAnimatingPreview] = useState(false);

  // Use cases tab
  const [activeUseCase, setActiveUseCase] = useState(0);

  // Interactive demo state
  const [demoInput, setDemoInput] = useState('sarson tel 15 litre');
  const [demoTarget, setDemoTarget] = useState<'product' | 'customer'>('product');
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoResult, setDemoResult] = useState<DemoResultState | null>(null);

  const activePreset = HERO_PRESETS[selectedPresetIdx];

  const replayHeroPipeline = (presetIdx = selectedPresetIdx) => {
    setSelectedPresetIdx(presetIdx);
    setPipelineStep(0);
    setIsAnimatingPreview(true);
  };

  useEffect(() => {
    if (!isAnimatingPreview) return;
    if (pipelineStep >= 5) {
      setIsAnimatingPreview(false);
      return;
    }
    const t = window.setTimeout(() => {
      setPipelineStep((s) => s + 1);
    }, 450);
    return () => clearTimeout(t);
  }, [isAnimatingPreview, pipelineStep]);

  const enterDemoWorkspace = () => {
    saveOperatorSession(DEFAULT_DEMO_SESSION);
    navigate('/app/overview');
  };

  const runInteractiveDemo = async () => {
    const q = demoInput.trim();
    if (!q) return;
    setDemoLoading(true);

    try {
      const res = await fetch('/api/semantic/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q, target: demoTarget }),
      });

      if (res.ok) {
        const data = await res.json();
        const best = data.match?.bestMatch;
        const score = Math.round((data.match?.bestScore || 0) * 100);
        setDemoResult({
          mode: 'live-api',
          query: q,
          customerOrProduct:
            demoTarget === 'customer'
              ? best?.companyName || 'No confident customer match'
              : best?.name || 'No confident SKU match',
          matchedSku: demoTarget === 'product' ? best?.sku : best?.city,
          confidence: score,
          explanation: data.match?.explanation || 'Evaluated via Vynera semantic index.',
          isAmbiguous: Boolean(data.match?.isAmbiguous),
          clarificationQuestion: data.match?.clarificationQuestion,
          engineLabel: data.engineUsed || 'Vynera Semantic Engine',
        });
        setDemoLoading(false);
        return;
      }
    } catch {
      // Fall back transparently to local preview matching when API is offline
    }

    const lower = q.toLowerCase();
    const isOil = lower.includes('tel') || lower.includes('oil') || lower.includes('sarson');
    const isAmbiguous = lower === 'fortune tel' || lower.includes('chawal') && !lower.includes('25');
    setDemoResult({
      mode: 'sample-preview',
      query: q,
      customerOrProduct:
        demoTarget === 'customer'
          ? 'Sharma Kirana & General Store (Jaipur)'
          : isOil
          ? 'Fortune Kachi Ghani Mustard Oil 15L Tin'
          : 'Tata Iodized Salt 1kg Bag',
      matchedSku: demoTarget === 'customer' ? 'Jaipur · Gold Tier' : isOil ? 'SKU-FM-15L' : 'SKU-TS-1KG',
      confidence: isAmbiguous ? 79 : 93,
      explanation: isAmbiguous
        ? 'Sample preview: top-2 candidates sit within the 6.5% ambiguity margin; Vynera asks for clarification.'
        : 'Sample preview: matched bilingual alias & pack attributes in multi-space index.',
      isAmbiguous,
      clarificationQuestion: isAmbiguous
        ? 'Did you mean Fortune Kachi Ghani Mustard Oil 15L or Sunlite Refined Sunflower Oil 15L?'
        : null,
      engineLabel: 'Sample Preview (API unreachable)',
    });
    setDemoLoading(false);
  };

  return (
    <div className="min-h-screen bg-[#050a08] text-[#f5f0e6] overflow-x-hidden">
      {/* Navigation */}
      <header className="fixed top-0 inset-x-0 z-50 bg-[#050a08]/85 backdrop-blur-xl border-b border-[rgba(245,240,230,0.08)]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3 shrink-0">
            <BrandMark size="md" />
            <span className="font-display font-semibold text-lg tracking-tight text-[#f5f0e6]">
              Vynera <span className="text-[#c4f000]">AI</span>
            </span>
          </Link>

          <nav className="hidden lg:flex items-center gap-7 text-xs font-medium text-[#d4cfcc]">
            <a href="#intro" className="hover:text-[#c4f000] transition-colors">
              Overview
            </a>
            <a href="#problem-solution" className="hover:text-[#c4f000] transition-colors">
              Problem & Solution
            </a>
            <a href="#how-it-works" className="hover:text-[#c4f000] transition-colors">
              How It Works
            </a>
            <a href="#use-cases" className="hover:text-[#c4f000] transition-colors">
              Use Cases
            </a>
            <a href="#technology" className="hover:text-[#c4f000] transition-colors">
              Technology
            </a>
            <a href="#interactive-demo" className="hover:text-[#c4f000] transition-colors">
              Interactive Demo
            </a>
          </nav>

          <div className="hidden sm:flex items-center gap-3 shrink-0">
            <Link
              to="/sign-in"
              className="px-3.5 py-2 rounded-xl text-xs font-medium text-[#d4cfcc] hover:text-[#f5f0e6] hover:bg-[rgba(245,240,230,0.05)] transition-colors"
            >
              Sign in
            </Link>
            <button
              type="button"
              onClick={enterDemoWorkspace}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#c4f000] hover:bg-[#b2dc00] text-[#050a08] text-xs font-semibold transition-all shadow-[0_0_24px_rgba(196,240,0,0.2)]"
            >
              <span>Enter Workspace</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileNavOpen((o) => !o)}
            aria-label="Toggle navigation menu"
            className="lg:hidden p-2 rounded-lg text-[#d4cfcc] hover:text-[#f5f0e6] hover:bg-[rgba(245,240,230,0.06)]"
          >
            {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Nav Drawer */}
        <AnimatePresence>
          {mobileNavOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="lg:hidden border-t border-[rgba(245,240,230,0.08)] bg-[#080e0b] px-6 py-4 space-y-3"
            >
              <div className="grid grid-cols-2 gap-2 text-xs text-[#d4cfcc]">
                <a href="#intro" onClick={() => setMobileNavOpen(false)} className="py-1.5">Overview</a>
                <a href="#problem-solution" onClick={() => setMobileNavOpen(false)} className="py-1.5">Problem & Solution</a>
                <a href="#how-it-works" onClick={() => setMobileNavOpen(false)} className="py-1.5">How It Works</a>
                <a href="#use-cases" onClick={() => setMobileNavOpen(false)} className="py-1.5">Use Cases</a>
                <a href="#technology" onClick={() => setMobileNavOpen(false)} className="py-1.5">Technology</a>
                <a href="#interactive-demo" onClick={() => setMobileNavOpen(false)} className="py-1.5">Interactive Demo</a>
              </div>
              <div className="flex gap-2 pt-2 border-t border-[rgba(245,240,230,0.08)]">
                <Link
                  to="/sign-in"
                  className="flex-1 text-center py-2.5 rounded-xl border border-[rgba(245,240,230,0.12)] text-xs font-medium text-[#f5f0e6]"
                >
                  Sign in
                </Link>
                <button
                  type="button"
                  onClick={enterDemoWorkspace}
                  className="flex-1 py-2.5 rounded-xl bg-[#c4f000] text-[#050a08] text-xs font-semibold"
                >
                  Enter Workspace
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* 1. Editorial Hero */}
      <section className="relative pt-28 pb-20 lg:pt-36 lg:pb-28 px-5 sm:px-8 vynera-grid-bg">
        <div className="absolute top-24 left-[12%] w-[26rem] h-[26rem] bg-[#c4f000]/8 rounded-full blur-[140px] pointer-events-none" />
        <div className="absolute bottom-12 right-[10%] w-[24rem] h-[24rem] bg-[#8a9a7a]/10 rounded-full blur-[130px] pointer-events-none" />

        <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-12 lg:gap-10 items-center relative z-10">
          {/* Left 6 cols: Bold Editorial Typography */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 space-y-7"
          >
            <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-[#0d1511] border border-[#c4f000]/30 text-[11px] font-mono tracking-[0.14em] uppercase text-[#c4f000]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#c4f000] animate-pulse" />
              Organic Intelligence × Futuristic Operations
            </div>

            <h1 className="font-display text-[clamp(2.9rem,6vw,5.15rem)] font-semibold leading-[1.02] tracking-tight text-[#f5f0e6]">
              Your business speaks.
              <br />
              <span className="italic font-medium text-[#c4f000]">Vynera understands.</span>
            </h1>

            <p className="text-base sm:text-lg text-[#d4cfcc] leading-relaxed max-w-xl font-light">
              Turn messy Hinglish WhatsApp chats, voice notes, handwritten order slips, and PDF invoices into verified B2B workflows—matched semantically, checked against credit and inventory rules, and approved by humans.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <button
                type="button"
                onClick={enterDemoWorkspace}
                className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-xl bg-[#c4f000] hover:bg-[#b2dc00] text-[#050a08] text-sm font-semibold transition-all shadow-[0_0_32px_rgba(196,240,0,0.25)]"
              >
                <span>Open Live Workspace</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href="#interactive-demo"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl border border-[rgba(245,240,230,0.14)] bg-[#0b120e]/80 hover:bg-[#111b15] text-sm font-medium text-[#f5f0e6] transition-colors"
              >
                <Play className="w-3.5 h-3.5 text-[#c4f000]" />
                <span>Try Semantic Matcher</span>
              </a>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-6 border-t border-[rgba(245,240,230,0.08)] max-w-lg">
              <div>
                <div className="font-mono text-xs text-[#c4f000]">4 Channels</div>
                <div className="text-xs text-[#9a958a] mt-0.5">Text, Voice, Photo, PDF</div>
              </div>
              <div>
                <div className="font-mono text-xs text-[#c4f000]">Multi-Space SIE</div>
                <div className="text-xs text-[#9a958a] mt-0.5">Hindi & Trade Aliases</div>
              </div>
              <div>
                <div className="font-mono text-xs text-[#c4f000]">100% Gated</div>
                <div className="text-xs text-[#9a958a] mt-0.5">Human Sign-off Control</div>
              </div>
            </div>
          </motion.div>

          {/* Right 6 cols: Animated Interactive Workflow Preview */}
          <motion.div
            initial={{ opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6"
          >
            <div className="vynera-surface-elevated rounded-2xl p-5 sm:p-6 space-y-5 relative overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-mono text-[#d4cfcc]">
                  <span className="w-2 h-2 rounded-full bg-[#c4f000] animate-pulse" />
                  <span>INTERACTIVE WORKFLOW PREVIEW</span>
                </div>
                <button
                  type="button"
                  onClick={() => replayHeroPipeline(selectedPresetIdx)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[rgba(245,240,230,0.05)] hover:bg-[#c4f000]/15 text-[11px] font-mono text-[#c4f000] border border-[rgba(245,240,230,0.08)] transition-colors"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Replay Pipeline</span>
                </button>
              </div>

              {/* Channel Switcher */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.08)]">
                {HERO_PRESETS.map((preset, idx) => {
                  const Icon = preset.Icon;
                  const active = idx === selectedPresetIdx;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => replayHeroPipeline(idx)}
                      className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-[11px] font-medium transition-all ${
                        active
                          ? 'bg-[#c4f000]/15 text-[#c4f000] border border-[#c4f000]/35'
                          : 'text-[#9a958a] hover:text-[#f5f0e6] border border-transparent'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{preset.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Raw Message Card */}
              <div className="rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.08)] p-4 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-mono text-[#8a9a7a]">
                  <span>{activePreset.channel}</span>
                  <span>Lang: {activePreset.language}</span>
                </div>
                <p className="text-sm text-[#f5f0e6] leading-relaxed">{activePreset.rawInput}</p>
              </div>

              {/* Animated 5-Stage Pipeline */}
              <div className="space-y-2">
                {PIPELINE_STAGES.map((stage) => {
                  const active = pipelineStep >= stage.id;
                  const current = isAnimatingPreview && pipelineStep === stage.id - 1;
                  return (
                    <div
                      key={stage.id}
                      className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border transition-all duration-300 ${
                        active
                          ? 'bg-[#c4f000]/8 border-[#c4f000]/30 text-[#f5f0e6]'
                          : current
                          ? 'bg-[#121c16] border-[#8a9a7a]/40 text-[#d4cfcc]'
                          : 'bg-[#050a08]/70 border-[rgba(245,240,230,0.06)] text-[#6a6560]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`font-mono text-[11px] w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${
                            active
                              ? 'bg-[#c4f000] text-[#050a08] font-semibold'
                              : 'bg-[rgba(245,240,230,0.05)] text-[#8a9a7a]'
                          }`}
                        >
                          0{stage.id}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-medium truncate">{stage.title}</div>
                          <div className="text-[11px] text-[#8a9a7a] truncate">{stage.detail}</div>
                        </div>
                      </div>
                      {active && <Check className="w-4 h-4 text-[#c4f000] shrink-0" />}
                    </div>
                  );
                })}
              </div>

              {/* Output Summary Card */}
              <AnimatePresence mode="wait">
                {pipelineStep >= 3 && (
                  <motion.div
                    key={activePreset.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="rounded-xl bg-[#0a110d] border border-[rgba(245,240,230,0.09)] p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-[#9a958a]">Matched Account:</span>
                      <span className="font-medium text-[#f5f0e6] truncate">
                        {activePreset.customer}
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {activePreset.items.map((item) => (
                        <div
                          key={item.raw}
                          className="flex items-center justify-between gap-2 text-[11px] font-mono bg-[#050a08] px-2.5 py-1.5 rounded-lg border border-[rgba(245,240,230,0.06)]"
                        >
                          <span className="text-[#d4cfcc] truncate">{item.matched}</span>
                          <span className="text-[#c4f000] shrink-0">
                            {item.qty} · {item.score}
                          </span>
                        </div>
                      ))}
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[rgba(245,240,230,0.07)] text-[11px]">
                      <span className="text-[#8a9a7a]">{activePreset.ruleNote}</span>
                      <span className="font-mono font-semibold text-[#c4f000]">
                        {activePreset.decision}
                      </span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. Product Introduction (Asymmetric Manifesto) */}
      <section id="intro" className="py-20 lg:py-28 px-5 sm:px-8 border-t border-[rgba(245,240,230,0.08)] bg-[#080e0b]">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5 space-y-4">
            <div className="text-xs font-mono uppercase tracking-[0.18em] text-[#c4f000]">
              01 · Product Introduction
            </div>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold leading-[1.1] text-[#f5f0e6]">
              Commerce doesn&apos;t happen in clean forms.
            </h2>
          </div>
          <div className="lg:col-span-7 space-y-6 lg:pl-8">
            <p className="text-lg sm:text-xl text-[#d4cfcc] font-light leading-relaxed">
              Real distributors, wholesalers, and MSMEs receive orders over informal WhatsApp voice notes, photographed counter slips, bilingual Hinglish texts, and scanned PDFs—often with colloquial item names and missing pack sizes.
            </p>
            <p className="text-sm sm:text-base text-[#9a958a] leading-relaxed">
              Vynera AI sits quietly between those messy customer channels and your operational ledger. It extracts structured intent without hallucinating missing fields, resolves colloquial terms to master SKUs via Superlinked semantic indexing, enforces deterministic credit and stock rules, and pauses at a human approval gate before any commitment is sent.
            </p>
            <div className="grid sm:grid-cols-3 gap-4 pt-4">
              {[
                { label: 'No Guessing', value: 'Ambiguity Margin Gate' },
                { label: 'No Silent Overrides', value: 'Deterministic Policy Engine' },
                { label: 'No Auto-Commitments', value: 'Human-Gated Approvals' },
              ].map((stat) => (
                <div key={stat.label} className="p-4 rounded-xl vynera-surface">
                  <div className="text-[11px] font-mono uppercase tracking-wider text-[#8a9a7a]">
                    {stat.label}
                  </div>
                  <div className="text-sm font-semibold text-[#f5f0e6] mt-1">{stat.value}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3. Problem & Solution */}
      <section id="problem-solution" className="py-20 lg:py-28 px-5 sm:px-8 border-t border-[rgba(245,240,230,0.08)]">
        <div className="max-w-7xl mx-auto space-y-14">
          <div className="max-w-3xl space-y-4">
            <div className="text-xs font-mono uppercase tracking-[0.18em] text-[#c4f000]">
              02 · Problem & Solution
            </div>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold leading-tight">
              Disconnected inputs meet{' '}
              <span className="italic text-[#c4f000]">one unified intelligence layer.</span>
            </h2>
          </div>

          <div className="grid lg:grid-cols-12 gap-6">
            {/* Problem Column */}
            <div className="lg:col-span-6 vynera-surface rounded-2xl p-7 space-y-6">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono uppercase tracking-wider text-[#e86400]">
                  Before Vynera · Fragmented Desk
                </span>
                <span className="text-xs text-[#9a958a]">Manual re-entry</span>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                {[
                  { icon: MessageSquare, title: 'Hinglish WhatsApp Texts', desc: '"20 bag namak aur 10 tel" buried in active chats' },
                  { icon: Mic, title: 'Spoken Voice Memos', desc: 'Regional Hindi audio requiring manual replay' },
                  { icon: ImageIcon, title: 'Handwritten Counter Chits', desc: 'Photographed slips with abbreviations' },
                  { icon: FileText, title: 'PDF Purchase Orders', desc: 'Slow line-by-line checking against credit limits' },
                ].map((item) => (
                  <div
                    key={item.title}
                    className="p-4 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.07)] space-y-2"
                  >
                    <item.icon className="w-5 h-5 text-[#e8a800]" />
                    <div className="text-sm font-semibold text-[#f5f0e6]">{item.title}</div>
                    <p className="text-xs text-[#9a958a] leading-relaxed">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Solution Column */}
            <div className="lg:col-span-6 vynera-surface-elevated rounded-2xl p-7 border-[#c4f000]/25 space-y-6">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono uppercase tracking-wider text-[#c4f000]">
                  With Vynera · Verified Pipeline
                </span>
                <span className="text-xs text-[#8a9a7a]">Audit-backed</span>
              </div>
              <div className="space-y-3.5">
                {[
                  {
                    title: 'Structured Multimodal Capture',
                    desc: 'Extracts buyer, items, quantities, dates, and explicitly flags unmentioned fields instead of inventing them.',
                  },
                  {
                    title: 'Semantic SKU & Account Resolution',
                    desc: 'Scores vector similarity + bilingual lexical aliases + pack attributes to match colloquial phrasing cleanly.',
                  },
                  {
                    title: 'Automated Policy & Credit Checks',
                    desc: 'Evaluates credit ceiling, overdue day limits, MOQ, active delivery zone, and free-to-promise stock.',
                  },
                  {
                    title: 'One-Click Human Approval & Reply',
                    desc: 'Generates a Hindi or English reply draft and reserves stock only after an operator approves.',
                  },
                ].map((sol) => (
                  <div
                    key={sol.title}
                    className="flex items-start gap-3.5 p-4 rounded-xl bg-[#070d0a] border border-[rgba(196,240,0,0.16)]"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#c4f000] shrink-0 mt-0.5" />
                    <div>
                      <div className="text-sm font-semibold text-[#f5f0e6]">{sol.title}</div>
                      <p className="text-xs text-[#9a958a] mt-1 leading-relaxed">{sol.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. How It Works */}
      <section id="how-it-works" className="py-20 lg:py-28 px-5 sm:px-8 border-t border-[rgba(245,240,230,0.08)] bg-[#080e0b]">
        <div className="max-w-7xl mx-auto space-y-14">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <div className="text-xs font-mono uppercase tracking-[0.18em] text-[#c4f000]">
                03 · How It Works
              </div>
              <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold leading-tight">
                Five disciplined stages from raw input to signed action.
              </h2>
            </div>
            <p className="text-sm text-[#9a958a] max-w-sm">
              Every stage emits a verifiable trace into the chronological audit log.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { num: '01', title: 'Receive', desc: 'Capture WhatsApp text, voice audio, handwritten photos, or PDF purchase orders.' },
              { num: '02', title: 'Extract', desc: 'Gemini transcribes & parses structured JSON while marking missing fields honestly.' },
              { num: '03', title: 'Match', desc: 'Superlinked SIE ranks candidate SKUs and buyer accounts with ambiguity guardrails.' },
              { num: '04', title: 'Validate', desc: 'Deterministic engine checks credit limit, overdue days, MOQ, zone & warehouse stock.' },
              { num: '05', title: 'Approve', desc: 'Operator reviews recommendations, edits the bilingual reply, and reserves inventory.' },
            ].map((step) => (
              <div
                key={step.num}
                className="vynera-surface rounded-2xl p-6 flex flex-col justify-between gap-6 hover:border-[#c4f000]/30 transition-colors"
              >
                <div className="font-display text-5xl font-semibold text-[#c4f000]/25 leading-none">
                  {step.num}
                </div>
                <div>
                  <h3 className="font-display text-xl font-semibold text-[#f5f0e6] mb-2">
                    {step.title}
                  </h3>
                  <p className="text-xs text-[#9a958a] leading-relaxed">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Capabilities */}
      <section id="capabilities" className="py-20 lg:py-28 px-5 sm:px-8 border-t border-[rgba(245,240,230,0.08)]">
        <div className="max-w-7xl mx-auto space-y-14">
          <div className="max-w-2xl space-y-3">
            <div className="text-xs font-mono uppercase tracking-[0.18em] text-[#c4f000]">
              04 · Capabilities
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold">
              Engineered for operational precision.
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { icon: Globe, title: 'Hindi, Hinglish & English', desc: 'Understands code-mixed trade language like "bori", "peti", "namak", and "sarson tel".' },
              { icon: ImageIcon, title: 'Multimodal Intake', desc: 'Handles text messages, microphone/audio recordings, order photos, and PDF documents.' },
              { icon: Cpu, title: 'Multi-Space Matching', desc: 'Combines dense embeddings, lexical trigram aliases, and pack-unit attribute weights.' },
              { icon: HelpCircle, title: 'Clarification Loop', desc: 'When top-2 candidates are too close, pauses and lets operators or buyers disambiguate.' },
              { icon: Users, title: 'Customer Credit Ledger', desc: 'Tracks credit ceilings, outstanding balances, overdue aging, and regional buyer aliases.' },
              { icon: Boxes, title: 'Stock & MOQ Checks', desc: 'Separates physical stock from reserved quantities to compute real free-to-promise units.' },
              { icon: ShieldCheck, title: 'Human Approval Gate', desc: 'Monetary commitments and dispatch confirmations cannot send without explicit approval.' },
              { icon: Lock, title: 'Chronological Audit Trail', desc: 'Logs every extraction, rule check, human decision, and reply dispatch with timestamps.' },
            ].map((cap) => (
              <div
                key={cap.title}
                className="vynera-surface rounded-2xl p-6 space-y-3 hover:border-[#c4f000]/30 transition-colors"
              >
                <div className="w-10 h-10 rounded-xl bg-[#c4f000]/10 border border-[#c4f000]/25 flex items-center justify-center">
                  <cap.icon className="w-5 h-5 text-[#c4f000]" />
                </div>
                <h3 className="text-sm font-semibold text-[#f5f0e6]">{cap.title}</h3>
                <p className="text-xs text-[#9a958a] leading-relaxed">{cap.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Use Cases */}
      <section id="use-cases" className="py-20 lg:py-28 px-5 sm:px-8 border-t border-[rgba(245,240,230,0.08)] bg-[#080e0b]">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-5">
            <div className="text-xs font-mono uppercase tracking-[0.18em] text-[#c4f000]">
              05 · Use Cases
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold leading-tight">
              Built around how Indian wholesale & MSME desks operate.
            </h2>
            <div className="space-y-2 pt-2">
              {USE_CASES.map((uc, idx) => (
                <button
                  key={uc.tag}
                  type="button"
                  onClick={() => setActiveUseCase(idx)}
                  className={`w-full text-left p-4 rounded-xl border transition-all ${
                    activeUseCase === idx
                      ? 'bg-[#c4f000]/10 border-[#c4f000]/35 text-[#f5f0e6]'
                      : 'bg-[#050a08] border-[rgba(245,240,230,0.07)] text-[#9a958a] hover:text-[#f5f0e6]'
                  }`}
                >
                  <div className="text-[11px] font-mono text-[#c4f000]">{uc.tag}</div>
                  <div className="text-sm font-medium mt-1">{uc.title}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="vynera-surface-elevated rounded-2xl p-7 sm:p-9 space-y-6">
              <div className="inline-block px-3 py-1 rounded-full bg-[#c4f000]/10 border border-[#c4f000]/25 text-[11px] font-mono text-[#c4f000]">
                {USE_CASES[activeUseCase].tag}
              </div>
              <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#f5f0e6]">
                {USE_CASES[activeUseCase].title}
              </h3>

              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.08)]">
                  <div className="text-[11px] font-mono text-[#8a9a7a] mb-1.5">INCOMING SIGNAL</div>
                  <div className="text-sm text-[#f5f0e6]">{USE_CASES[activeUseCase].input}</div>
                </div>
                <div className="p-4 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.08)]">
                  <div className="text-[11px] font-mono text-[#c4f000] mb-1.5">VYNERA RESOLUTION</div>
                  <div className="text-sm text-[#d4cfcc]">{USE_CASES[activeUseCase].outcome}</div>
                </div>
                <div className="p-4 rounded-xl bg-[#0a130e] border border-[#7ab800]/25">
                  <div className="text-[11px] font-mono text-[#9ad400] mb-1.5">SAFETY GUARDRAIL</div>
                  <div className="text-sm text-[#d4cfcc]">{USE_CASES[activeUseCase].guardrail}</div>
                </div>
              </div>

              <button
                type="button"
                onClick={enterDemoWorkspace}
                className="inline-flex items-center gap-2 text-xs font-semibold text-[#c4f000] hover:underline"
              >
                <span>Test this workflow inside the Approval Center</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Technology (Honest Architecture) */}
      <section id="technology" className="py-20 lg:py-28 px-5 sm:px-8 border-t border-[rgba(245,240,230,0.08)]">
        <div className="max-w-7xl mx-auto space-y-12">
          <div className="max-w-2xl space-y-3">
            <div className="text-xs font-mono uppercase tracking-[0.18em] text-[#c4f000]">
              06 · Honest Technology Stack
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold">
              Composable AI paired with deterministic rules.
            </h2>
            <p className="text-sm text-[#9a958a]">
              No black-box autonomy. Every layer has an explicit role and transparent fallback behavior.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <div className="vynera-surface rounded-2xl p-7 space-y-4">
              <div className="flex items-center justify-between">
                <Cpu className="w-7 h-7 text-[#c4f000]" />
                <span className="text-[11px] font-mono text-[#8a9a7a]">Semantic Retrieval</span>
              </div>
              <h3 className="font-display text-xl font-semibold">Superlinked SIE</h3>
              <p className="text-xs text-[#9a958a] leading-relaxed">
                Multi-space indexing across product names, colloquial Hindi aliases, brands, and customer locations. Supports external Python Superlinked Server or native multi-space fallback.
              </p>
              <div className="pt-2 border-t border-[rgba(245,240,230,0.07)] text-[11px] font-mono text-[#c4f000]">
                /superlinked_sie/app.py
              </div>
            </div>

            <div className="vynera-surface rounded-2xl p-7 space-y-4">
              <div className="flex items-center justify-between">
                <Zap className="w-7 h-7 text-[#c4f000]" />
                <span className="text-[11px] font-mono text-[#8a9a7a]">Multimodal Reasoning</span>
              </div>
              <h3 className="font-display text-xl font-semibold">Google Gemini</h3>
              <p className="text-xs text-[#9a958a] leading-relaxed">
                Extracts structured fields from Hinglish text, audio recordings, photos, and PDFs, generates embeddings, and drafts polite bilingual replies with explicit safety notes.
              </p>
              <div className="pt-2 border-t border-[rgba(245,240,230,0.07)] text-[11px] font-mono text-[#c4f000]">
                Server-side @google/genai
              </div>
            </div>

            <div className="vynera-surface rounded-2xl p-7 space-y-4">
              <div className="flex items-center justify-between">
                <Database className="w-7 h-7 text-[#c4f000]" />
                <span className="text-[11px] font-mono text-[#8a9a7a]">Persistence & Rules</span>
              </div>
              <h3 className="font-display text-xl font-semibold">Express + Data Ledger</h3>
              <p className="text-xs text-[#9a958a] leading-relaxed">
                Deterministic credit, MOQ, stock reservation, and audit log APIs backed by persistent workspace storage—ready to connect with Supabase PostgreSQL when provisioned.
              </p>
              <div className="pt-2 border-t border-[rgba(245,240,230,0.07)] text-[11px] font-mono text-[#8a9a7a]">
                Local JSON Ledger · Supabase-ready
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. Interactive Semantic Demo */}
      <section id="interactive-demo" className="py-20 lg:py-28 px-5 sm:px-8 border-t border-[rgba(245,240,230,0.08)] bg-[#080e0b]">
        <div className="max-w-4xl mx-auto space-y-10">
          <div className="text-center space-y-3">
            <div className="text-xs font-mono uppercase tracking-[0.18em] text-[#c4f000]">
              07 · Interactive Semantic Demo
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold">
              Test messy Hinglish matching live.
            </h2>
            <p className="text-sm text-[#9a958a] max-w-xl mx-auto">
              Query the semantic matcher with colloquial product or buyer names—queries hit the active backend API when running, or clearly fall back to sample mode.
            </p>
          </div>

          <div className="vynera-surface-elevated rounded-2xl p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex p-1 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.08)]">
                <button
                  type="button"
                  onClick={() => setDemoTarget('product')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    demoTarget === 'product'
                      ? 'bg-[#c4f000] text-[#050a08]'
                      : 'text-[#9a958a] hover:text-[#f5f0e6]'
                  }`}
                >
                  Match Product SKU
                </button>
                <button
                  type="button"
                  onClick={() => setDemoTarget('customer')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    demoTarget === 'customer'
                      ? 'bg-[#c4f000] text-[#050a08]'
                      : 'text-[#9a958a] hover:text-[#f5f0e6]'
                  }`}
                >
                  Match Customer Alias
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {[
                  { label: 'sarson tel 15 litre', target: 'product' as const },
                  { label: 'Fortune tel', target: 'product' as const },
                  { label: 'gehu aata 10 kilo', target: 'product' as const },
                  { label: 'Sharma ji Jaipur', target: 'customer' as const },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setDemoTarget(preset.target);
                      setDemoInput(preset.label);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-[#050a08] hover:border-[#c4f000]/35 border border-[rgba(245,240,230,0.08)] text-[11px] text-[#d4cfcc] transition-colors"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={demoInput}
                onChange={(e) => setDemoInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && runInteractiveDemo()}
                placeholder="Type Hindi, Hinglish, or misspelled reference..."
                className="flex-1 bg-[#050a08] border border-[rgba(245,240,230,0.1)] rounded-xl px-4 py-3 text-sm text-[#f5f0e6] placeholder:text-[#6a6560] focus:border-[#c4f000]/50 focus:outline-none"
              />
              <button
                type="button"
                disabled={demoLoading || !demoInput.trim()}
                onClick={runInteractiveDemo}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#c4f000] hover:bg-[#b2dc00] text-[#050a08] text-xs font-semibold disabled:opacity-50 whitespace-nowrap"
              >
                <Sparkles className="w-4 h-4" />
                <span>{demoLoading ? 'Resolving...' : 'Run Matcher'}</span>
              </button>
            </div>

            {demoResult && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-xl bg-[#050a08] border border-[#c4f000]/30 p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-mono text-[#c4f000]">
                    {demoResult.mode === 'live-api' ? 'LIVE BACKEND RESPONSE' : 'SAMPLE PREVIEW MODE'} ·{' '}
                    {demoResult.engineLabel}
                  </div>
                  <div className="font-mono text-xs text-[#f5f0e6]">
                    Confidence: <span className="text-[#c4f000]">{demoResult.confidence}%</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="text-base font-semibold text-[#f5f0e6]">
                    {demoResult.customerOrProduct}
                  </div>
                  {demoResult.matchedSku && (
                    <span className="font-mono text-xs text-[#8a9a7a]">{demoResult.matchedSku}</span>
                  )}
                </div>

                <p className="text-xs text-[#d4cfcc] leading-relaxed">{demoResult.explanation}</p>

                {demoResult.clarificationQuestion && (
                  <div className="p-3 rounded-lg bg-[#e8a800]/10 border border-[#e8a800]/30 text-xs text-[#e8a800]">
                    Clarification Triggered: {demoResult.clarificationQuestion}
                  </div>
                )}
              </motion.div>
            )}
          </div>
        </div>
      </section>

      {/* 9. Trust & Safety */}
      <section className="py-20 lg:py-24 px-5 sm:px-8 border-t border-[rgba(245,240,230,0.08)]">
        <div className="max-w-7xl mx-auto space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <div className="text-xs font-mono uppercase tracking-[0.18em] text-[#c4f000]">
              08 · Trust & Safety
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold">
              AI proposes. Humans authorize.
            </h2>
            <p className="text-sm text-[#9a958a]">
              Monetary commitments, stock reservations, and outbound confirmations are strictly guarded.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { icon: ShieldCheck, title: 'Human Monetary Gate', desc: 'Orders never reserve stock or dispatch confirmations without explicit operator review.' },
              { icon: HelpCircle, title: 'Ambiguity Guardrail', desc: 'Close semantic matches pause for clarification rather than guessing the wrong SKU.' },
              { icon: Lock, title: 'Deterministic Policies', desc: 'Credit limits, overdue aging, and MOQ thresholds run as auditable rules.' },
              { icon: Database, title: 'Immutable Audit Logs', desc: 'Every AI decision and human override is recorded with actor and timestamp.' },
            ].map((item) => (
              <div key={item.title} className="vynera-surface rounded-2xl p-6 space-y-3">
                <item.icon className="w-6 h-6 text-[#c4f000]" />
                <h3 className="text-sm font-semibold text-[#f5f0e6]">{item.title}</h3>
                <p className="text-xs text-[#9a958a] leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 10. Final CTA */}
      <section className="py-24 lg:py-32 px-5 sm:px-8 border-t border-[rgba(245,240,230,0.08)] bg-[#080e0b] relative overflow-hidden">
        <div className="absolute inset-x-0 bottom-0 h-64 bg-[#c4f000]/6 blur-[120px] pointer-events-none" />
        <div className="max-w-4xl mx-auto text-center space-y-8 relative z-10">
          <h2 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold leading-[1.06]">
            Every business conversation,{' '}
            <span className="italic text-[#c4f000]">verified.</span>
          </h2>
          <p className="text-base text-[#d4cfcc] max-w-xl mx-auto font-light">
            Step inside the Vynera AI Operations Command Center—test multimodal workflows, inspect semantic matching scores, and review approvals live.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={enterDemoWorkspace}
              className="inline-flex items-center gap-2.5 px-8 py-4 rounded-xl bg-[#c4f000] hover:bg-[#b2dc00] text-[#050a08] text-sm font-semibold transition-all shadow-[0_0_32px_rgba(196,240,0,0.22)]"
            >
              <span>Launch Vynera Workspace</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <Link
              to="/sign-in"
              className="px-7 py-4 rounded-xl border border-[rgba(245,240,230,0.14)] text-sm font-medium text-[#f5f0e6] hover:bg-[rgba(245,240,230,0.05)] transition-colors"
            >
              Operator Sign In
            </Link>
          </div>
        </div>
      </section>

      {/* 11. Footer */}
      <footer className="py-14 px-5 sm:px-8 border-t border-[rgba(245,240,230,0.08)] bg-[#050a08]">
        <div className="max-w-7xl mx-auto grid sm:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-[rgba(245,240,230,0.08)]">
          <div className="lg:col-span-2 space-y-3">
            <div className="flex items-center gap-2.5">
              <BrandMark size="sm" />
              <span className="font-display font-semibold text-base text-[#f5f0e6]">
                Vynera <span className="text-[#c4f000]">AI</span>
              </span>
            </div>
            <p className="text-xs text-[#9a958a] max-w-xs leading-relaxed">
              Your business speaks. Vynera understands. Organic intelligence built for real-world B2B and MSME operations.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-mono uppercase tracking-wider text-[#f5f0e6] mb-3">Platform</h4>
            <ul className="space-y-2 text-xs text-[#9a958a]">
              <li><a href="#intro" className="hover:text-[#c4f000]">Overview</a></li>
              <li><a href="#how-it-works" className="hover:text-[#c4f000]">How It Works</a></li>
              <li><a href="#capabilities" className="hover:text-[#c4f000]">Capabilities</a></li>
              <li><a href="#interactive-demo" className="hover:text-[#c4f000]">Semantic Demo</a></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-mono uppercase tracking-wider text-[#f5f0e6] mb-3">Workspace</h4>
            <ul className="space-y-2 text-xs text-[#9a958a]">
              <li><Link to="/app/overview" className="hover:text-[#c4f000]">Command Center</Link></li>
              <li><Link to="/app/inbox" className="hover:text-[#c4f000]">Intelligent Inbox</Link></li>
              <li><Link to="/app/intelligence" className="hover:text-[#c4f000]">AI Intelligence</Link></li>
              <li><Link to="/app/approvals" className="hover:text-[#c4f000]">Approval Center</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-mono uppercase tracking-wider text-[#f5f0e6] mb-3">Access</h4>
            <ul className="space-y-2 text-xs text-[#9a958a]">
              <li><Link to="/sign-in" className="hover:text-[#c4f000]">Sign In</Link></li>
              <li><Link to="/sign-up" className="hover:text-[#c4f000]">Create Workspace</Link></li>
              <li><Link to="/forgot-password" className="hover:text-[#c4f000]">Reset Password</Link></li>
            </ul>
          </div>
        </div>

        <div className="max-w-7xl mx-auto pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#6a6560]">
          <span>© 2026 Vynera AI. All rights reserved.</span>
          <span className="font-mono">Deep Forest-Black · Warm Ivory · Acid-Lime Design System</span>
        </div>
      </footer>
    </div>
  );
}
