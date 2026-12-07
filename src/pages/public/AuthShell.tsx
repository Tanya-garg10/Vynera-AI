import { motion } from 'motion/react';
import { ArrowLeft, CheckCircle2, Cpu, ShieldCheck, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BrandMark } from '../../components/BrandMark';

interface AuthShellProps {
  headline: React.ReactNode;
  subcopy: string;
  highlights: string[];
  backTo?: { label: string; to: string };
  children: React.ReactNode;
}

export function AuthShell({
  headline,
  subcopy,
  highlights,
  backTo = { label: 'Back to Vynera AI', to: '/' },
  children,
}: AuthShellProps) {
  return (
    <div className="min-h-screen bg-[#050a08] text-[#f5f0e6] grid lg:grid-cols-12">
      {/* Left Brand Storytelling Column (5 cols on lg) */}
      <div className="hidden lg:flex lg:col-span-5 xl:col-span-6 relative overflow-hidden bg-[#050a08] border-r border-[rgba(245,240,230,0.08)] flex-col justify-between p-12 xl:p-16">
        <div className="absolute inset-0 vynera-grid-bg opacity-60 pointer-events-none" />
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-[#c4f000]/10 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute bottom-0 right-0 w-[28rem] h-[28rem] bg-[#8a9a7a]/10 rounded-full blur-[120px] pointer-events-none" />

        <div className="relative z-10 flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-3 group">
            <BrandMark size="md" />
            <div>
              <div className="font-display font-semibold text-lg tracking-tight text-[#f5f0e6]">
                Vynera <span className="text-[#c4f000]">AI</span>
              </div>
              <div className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#8a9a7a]">
                Operations Intelligence
              </div>
            </div>
          </Link>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0d1410] border border-[rgba(245,240,230,0.09)] text-[11px] font-mono text-[#c4f000]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#c4f000]" />
            SIE + Gemini Ready
          </span>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 max-w-xl space-y-8 my-auto py-12"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#c4f000]/10 border border-[#c4f000]/25 text-[#c4f000] text-[11px] font-mono tracking-wider uppercase">
            <Sparkles className="w-3.5 h-3.5" />
            Organic Intelligence × Futuristic Operations
          </div>

          <h1 className="font-display text-4xl xl:text-5xl font-semibold leading-[1.08] tracking-tight text-[#f5f0e6]">
            {headline}
          </h1>

          <p className="text-base xl:text-lg text-[#d4cfcc] leading-relaxed font-light">
            {subcopy}
          </p>

          <div className="space-y-3 pt-2">
            {highlights.map((item) => (
              <div key={item} className="flex items-center gap-3 text-sm text-[#d4cfcc]">
                <CheckCircle2 className="w-4 h-4 text-[#c4f000] shrink-0" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Bottom Architectural Strip */}
        <div className="relative z-10 grid grid-cols-2 gap-4 pt-6 border-t border-[rgba(245,240,230,0.08)]">
          <div className="p-4 rounded-xl bg-[#0c1310]/90 border border-[rgba(245,240,230,0.07)]">
            <div className="flex items-center gap-2 text-xs font-medium text-[#f5f0e6]">
              <Cpu className="w-4 h-4 text-[#c4f000]" />
              <span>Superlinked SIE</span>
            </div>
            <p className="text-[11px] text-[#9a958a] mt-1">
              Multi-space semantic matching across Hindi, Hinglish & SKU aliases.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#0c1310]/90 border border-[rgba(245,240,230,0.07)]">
            <div className="flex items-center gap-2 text-xs font-medium text-[#f5f0e6]">
              <ShieldCheck className="w-4 h-4 text-[#c4f000]" />
              <span>Human-Gated Control</span>
            </div>
            <p className="text-[11px] text-[#9a958a] mt-1">
              Monetary commitments & stock reservations always require sign-off.
            </p>
          </div>
        </div>
      </div>

      {/* Right Authentication Panel (7 cols on lg) */}
      <div className="lg:col-span-7 xl:col-span-6 flex items-center justify-center p-6 sm:p-10 lg:p-14 bg-[#080e0b] relative">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-md space-y-6"
        >
          <div className="flex items-center justify-between">
            <Link
              to={backTo.to}
              className="inline-flex items-center gap-2 text-xs font-medium text-[#9a958a] hover:text-[#c4f000] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{backTo.label}</span>
            </Link>

            <div className="lg:hidden flex items-center gap-2">
              <BrandMark size="sm" />
              <span className="font-display font-semibold text-sm text-[#f5f0e6]">Vynera AI</span>
            </div>
          </div>

          {children}
        </motion.div>
      </div>
    </div>
  );
}
