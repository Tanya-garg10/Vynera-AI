import { ArrowRight, Building2, Eye, EyeOff, Info, Lock, Mail, User } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { DEFAULT_DEMO_SESSION, saveOperatorSession } from '../../utils/session';
import { AuthShell } from './AuthShell';

export function SignUpPage() {
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSignUp = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!fullName.trim() || !companyName.trim()) {
      setError('Please enter your name and company name.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid business email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    setTimeout(() => {
      saveOperatorSession({
        name: fullName.trim(),
        role: 'Workspace Admin',
        company: companyName.trim(),
        email: email.trim(),
        mode: 'local-session',
        signedInAt: new Date().toISOString(),
      });
      setLoading(false);
      navigate('/app/overview');
    }, 350);
  };

  return (
    <AuthShell
      headline={
        <>
          Built for real commerce.
          <br />
          <span className="text-[#c4f000]">Ready in minutes.</span>
        </>
      }
      subcopy="Set up a Vynera workspace for your wholesale, distribution, or Kirana operations desk—with every monetary action kept under human supervision."
      highlights={[
        'Pre-loaded Indian B2B SKU & customer alias intelligence',
        'Supports WhatsApp text, voice memos, slips & PDF invoices',
        'Full audit trail and configurable credit & MOQ rules',
      ]}
    >
      <div className="vynera-surface-elevated rounded-2xl p-7 sm:p-8 space-y-5">
        <div className="space-y-1.5">
          <h2 className="font-display text-2xl font-semibold text-[#f5f0e6]">
            Create your workspace
          </h2>
          <p className="text-xs text-[#9a958a]">
            Initialize your operator profile to explore Vynera AI.
          </p>
        </div>

        <div className="flex items-start gap-2.5 p-3 rounded-xl bg-[#0d1511] border border-[rgba(245,240,230,0.08)] text-[11px] text-[#9a958a] leading-relaxed">
          <Info className="w-4 h-4 text-[#c4f000] shrink-0 mt-0.5" />
          <span>
            Registration creates a <strong className="text-[#f5f0e6]">local operator session</strong> paired with the active Vynera API workspace.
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

        <form onSubmit={handleSignUp} className="space-y-3.5">
          <div className="grid sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="signup-name" className="text-xs text-[#d4cfcc] mb-1.5 block font-medium">
                Full Name
              </label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8a9a7a]" />
                <input
                  id="signup-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Rohan Kulkarni"
                  className="w-full bg-[#050a08] border border-[rgba(245,240,230,0.1)] rounded-xl pl-10 pr-3 py-2.5 text-sm text-[#f5f0e6] placeholder:text-[#6a6560] focus:border-[#c4f000]/50 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="signup-company" className="text-xs text-[#d4cfcc] mb-1.5 block font-medium">
                Business Name
              </label>
              <div className="relative">
                <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8a9a7a]" />
                <input
                  id="signup-company"
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Mahaveer Traders"
                  className="w-full bg-[#050a08] border border-[rgba(245,240,230,0.1)] rounded-xl pl-10 pr-3 py-2.5 text-sm text-[#f5f0e6] placeholder:text-[#6a6560] focus:border-[#c4f000]/50 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="signup-email" className="text-xs text-[#d4cfcc] mb-1.5 block font-medium">
              Work Email
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8a9a7a]" />
              <input
                id="signup-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ops@company.in"
                className="w-full bg-[#050a08] border border-[rgba(245,240,230,0.1)] rounded-xl pl-10 pr-4 py-2.5 text-sm text-[#f5f0e6] placeholder:text-[#6a6560] focus:border-[#c4f000]/50 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="signup-password" className="text-xs text-[#d4cfcc] mb-1.5 block font-medium">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8a9a7a]" />
              <input
                id="signup-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full bg-[#050a08] border border-[rgba(245,240,230,0.1)] rounded-xl pl-10 pr-10 py-2.5 text-sm text-[#f5f0e6] placeholder:text-[#6a6560] focus:border-[#c4f000]/50 focus:outline-none"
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

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[#c4f000] hover:bg-[#b2dc00] text-[#050a08] text-sm font-semibold transition-all shadow-[0_0_24px_rgba(196,240,0,0.18)] disabled:opacity-60"
          >
            {loading ? 'Provisioning Workspace...' : 'Create Workspace'}
          </button>
        </form>

        <button
          type="button"
          onClick={() => {
            saveOperatorSession(DEFAULT_DEMO_SESSION);
            navigate('/app/overview');
          }}
          className="w-full py-2.5 rounded-xl border border-[#c4f000]/30 text-[#c4f000] text-xs font-medium hover:bg-[#c4f000]/10 transition-colors flex items-center justify-center gap-2"
        >
          <span>Skip & Explore Demo Workspace</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>

        <p className="text-xs text-[#9a958a] text-center pt-2 border-t border-[rgba(245,240,230,0.08)]">
          Already have an account?{' '}
          <Link to="/sign-in" className="text-[#c4f000] hover:underline font-medium">
            Sign in
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
