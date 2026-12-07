import { ArrowRight, CheckCircle2, Info, Mail } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { DEFAULT_DEMO_SESSION, saveOperatorSession } from '../../utils/session';
import { AuthShell } from './AuthShell';

export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter the email address associated with your workspace.');
      return;
    }
    setSubmitted(true);
  };

  return (
    <AuthShell
      backTo={{ label: 'Back to Sign in', to: '/sign-in' }}
      headline={
        <>
          Controlled access
          <br />
          <span className="text-[#c4f000]">without guesswork.</span>
        </>
      }
      subcopy="Recover operator credentials safely. Every approval decision and inventory mutation remains protected by full audit trails."
      highlights={[
        'Role-verified approval authority for order commitments',
        'Immutable activity logs for every workflow decision',
        'Instant demo workspace access if you are evaluating Vynera',
      ]}
    >
      <div className="vynera-surface-elevated rounded-2xl p-7 sm:p-8 space-y-6">
        <div className="space-y-1.5">
          <h2 className="font-display text-2xl font-semibold text-[#f5f0e6]">
            Reset your password
          </h2>
          <p className="text-xs text-[#9a958a]">
            Enter your email address to request recovery instructions.
          </p>
        </div>

        {submitted ? (
          <div className="space-y-5">
            <div className="p-4 rounded-xl bg-[#7ab800]/10 border border-[#7ab800]/30 space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium text-[#c4f000]">
                <CheckCircle2 className="w-4 h-4" />
                <span>Recovery request recorded</span>
              </div>
              <p className="text-xs text-[#d4cfcc] leading-relaxed">
                For <span className="font-mono text-[#f5f0e6]">{email}</span>: in a Supabase Auth deployment, a signed reset link is emailed immediately. Because this preview runs in local demo mode, no external email was sent.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                saveOperatorSession(DEFAULT_DEMO_SESSION);
                navigate('/app/overview');
              }}
              className="w-full py-3 rounded-xl bg-[#c4f000] hover:bg-[#b2dc00] text-[#050a08] text-sm font-semibold transition-all flex items-center justify-center gap-2"
            >
              <span>Enter Demo Workspace Instead</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-[#0d1511] border border-[rgba(245,240,230,0.08)] text-[11px] text-[#9a958a] leading-relaxed">
              <Info className="w-4 h-4 text-[#c4f000] shrink-0 mt-0.5" />
              <span>
                Email delivery requires a connected Supabase Auth SMTP provider; local preview logs the request without dispatching external mail.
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

            <div>
              <label htmlFor="reset-email" className="text-xs text-[#d4cfcc] mb-1.5 block font-medium">
                Work Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8a9a7a]" />
                <input
                  id="reset-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full bg-[#050a08] border border-[rgba(245,240,230,0.1)] rounded-xl pl-10 pr-4 py-3 text-sm text-[#f5f0e6] placeholder:text-[#6a6560] focus:border-[#c4f000]/50 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[#c4f000] hover:bg-[#b2dc00] text-[#050a08] text-sm font-semibold transition-all shadow-[0_0_24px_rgba(196,240,0,0.18)]"
            >
              Send Recovery Instructions
            </button>
          </form>
        )}

        <p className="text-xs text-[#9a958a] text-center pt-2 border-t border-[rgba(245,240,230,0.08)]">
          Remembered your password?{' '}
          <Link to="/sign-in" className="text-[#c4f000] hover:underline font-medium">
            Sign in
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
