import { cn } from '../../utils/cn';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'outline' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  children: React.ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  className,
  disabled,
  children,
  ...props
}: ButtonProps) {
  const baseStyles = 'inline-flex items-center justify-center font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-[#050a08] disabled:opacity-50 disabled:cursor-not-allowed';

  const variants = {
    primary: 'bg-gradient-to-r from-[#c4f000] to-[#8a9a7a] hover:from-[#a3cc00] hover:to-[#6a7a5a] text-[#050a08] focus:ring-[#c4f000] shadow-lg shadow-[#c4f000]/20',
    secondary: 'bg-white/[0.06] hover:bg-white/[0.09] text-[#f5f0e6] border border-[rgba(245,240,230,0.1)] focus:ring-[#8a9a7a]',
    ghost: 'bg-transparent hover:bg-white/[0.05] text-[#f5f0e6] focus:ring-[#c4f000]',
    outline: 'bg-transparent border border-[rgba(245,240,230,0.12)] hover:bg-white/[0.05] text-[#f5f0e6] focus:ring-[#c4f000]',
    danger: 'bg-[#c44400] hover:bg-[#e86400] text-[#f5f0e6] focus:ring-[#c44400] shadow-lg shadow-[#c44400]/20',
  };

  const sizes = {
    sm: 'px-3 py-1.5 text-xs rounded-lg',
    md: 'px-4 py-2.5 text-sm rounded-lg',
    lg: 'px-6 py-3 text-base rounded-xl',
  };

  return (
    <button
      className={cn(baseStyles, variants[variant], sizes[size], className)}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <span className="inline-flex items-center gap-2">
          <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
          <span>Loading...</span>
        </span>
      ) : (
        children
      )}
    </button>
  );
}
