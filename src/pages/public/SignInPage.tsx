import { ArrowRight, Eye, EyeOff, Info, Lock, Mail } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { DEFAULT_DEMO_SESSION, saveOperatorSession } from '../../utils/session';
import { AuthShell } from './AuthShell';

export function SignInPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('arjun@vynera-demo.in');
  const [password, setPassword] = useState('••••••••••••');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid work email address.');
      return;
    }
    if (!password.trim() || password.length < 4) {
      setError('Please enter your workspace password (at least 4 characters).');
      return;
    }

    setLoading(true);
    setTimeout(() => {
      const displayName = email.split('@')[0].replace(/[._-]/g, ' ');
      const formattedName = displayName
        .split(' ')
        .filter(Boolean)
        .map((w) => w[0].toUpperCase() + w.slice(1))
        .join(' ');

      saveOperatorSession({
        name: email === DEFAULT_DEMO_SESSION.email ? DEFAULT_DEMO_SESSION.name : formattedName || 'Operator',
        role: 'Ops Director',
        company: 'Vynera Workspace',
        email: email.trim(),
        mode: 'local-session',
        signedInAt: new Date().toISOString(),
      });
      setLoading(false);
      navigate('/app/overview');
    }, 350);
  };

  const handleDemoEntry = () => {
    saveOperatorSession(DEFAULT_DEMO_SESSION);
    navigate('/app/overview');
  };

  return (
    <AuthShell
      headline={
        <>
          Your business speaks.
          <br />
          <span className="text-[#c4f000]">Vynera understands.</span>
        </>
      }
      subcopy="Sign in to review incoming WhatsApp orders, verify semantic SKU matches, and approve monetary commitments with full audit visibility."
      highlights={[
        'Multilingual Hinglish, Hindi & English extraction',
        'Semantic product & customer matching via Superlinked SIE',
        'Deterministic credit, overdue & MOQ rule enforcement',
      ]}
    >
      <div className="vynera-surface-elevated rounded-2xl p-7 sm:p-8 space-y-6">
        <div className="space-y-1.5">
          <h2 className="font-display text-2xl font-semibold text-[#f5f0e6]">
            Sign in to workspace
          </h2>
          <p className="text-xs text-[#9a958a]">
            Access your operations command center or launch the pre-seeded demo.
          </p>
        </div>

        <div className="flex items-start gap-2.5 p-3 rounded-xl bg-[#0d1511] border border-[rgba(245,240,230,0.08)] text-[11px] text-[#9a958a] leading-relaxed">
          <Info className="w-4 h-4 text-[#c4f000] shrink-0 mt-0.5" />
          <span>
            This workspace runs in <strong className="text-[#f5f0e6]">local demo session mode</strong> (no external Supabase Auth tenant attached in this environment).
          </span>
        </div>

        {error && (
          <div
            role="alert"
            className="p-3 rounded-xl bg-[#c44400]/15 border border-[#c44400]/40 text-xs text-[#f5f0e6]"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSignIn} className="space-y-4">
          <div>
            <label htmlFor="signin-email" className="text-xs text-[#d4cfcc] mb-1.5 block font-medium">
              Work Email
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8a9a7a]" />
              <input
                id="signin-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                autoComplete="email"
                className="w-full bg-[#050a08] border border-[rgba(245,240,230,0.1)] rounded-xl pl-10 pr-4 py-3 text-sm text-[#f5f0e6] placeholder:text-[#6a6560] focus:border-[#c4f000]/50 focus:outline-none transition-colors"
              />
            </div>
          </div>

          <div>
            <label htmlFor="signin-password" className="text-xs text-[#d4cfcc] mb-1.5 block font-medium">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8a9a7a]" />
              <input
                id="signin-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
                className="w-full bg-[#050a08] border border-[rgba(245,240,230,0.1)] rounded-xl pl-10 pr-10 py-3 text-sm text-[#f5f0e6] placeholder:text-[#6a6560] focus:border-[#c4f000]/50 focus:outline-none transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8a9a7a] hover:text-[#f5f0e6] p-1"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs pt-1">
            <label className="flex items-center gap-2 cursor-pointer text-[#9a958a]">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                className="rounded border-[rgba(245,240,230,0.2)] accent-[#c4f000]"
              />
              <span>Keep session active</span>
            </label>
            <Link to="/forgot-password" className="text-[#c4f000] hover:underline font-medium">
              Forgot password?
            </Link>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[#c4f000] hover:bg-[#b2dc00] text-[#050a08] text-sm font-semibold transition-all shadow-[0_0_24px_rgba(196,240,0,0.18)] disabled:opacity-60"
          >
            {loading ? 'Opening Workspace...' : 'Sign in'}
          </button>
        </form>

        <div className="relative py-1">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-[rgba(245,240,230,0.08)]" />
          </div>
          <div className="relative flex justify-center text-[11px] font-mono uppercase tracking-wider">
            <span className="bg-[#0e1612] px-3 text-[#8a9a7a]">or enter instantly</span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDemoEntry}
          className="w-full py-3 rounded-xl border border-[#c4f000]/35 bg-[#c4f000]/8 text-[#c4f000] text-sm font-medium hover:bg-[#c4f000]/15 transition-colors flex items-center justify-center gap-2"
        >
          <span>Enter Demo Workspace</span>
          <ArrowRight className="w-4 h-4" />
        </button>

        <p className="text-xs text-[#9a958a] text-center pt-2 border-t border-[rgba(245,240,230,0.08)]">
          New to Vynera AI?{' '}
          <Link to="/sign-up" className="text-[#c4f000] hover:underline font-medium">
            Create a workspace
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
