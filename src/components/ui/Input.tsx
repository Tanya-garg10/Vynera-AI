import { cn } from '../../utils/cn';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export function Input({ label, error, className, ...props }: InputProps) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label className="text-xs font-medium text-[#d4cfcc]">{label}</label>
      )}
      <input
        className={cn(
          'w-full px-3 py-2 rounded-lg bg-[#0d1210] border border-[rgba(245,240,230,0.08)] text-sm text-[#f5f0e6] placeholder:text-[#6a6560] focus:outline-none focus:border-[#c4f000]/50 focus:ring-1 focus:ring-[#c4f000]/20 transition-all',
          error && 'border-[#c44400]/50 focus:border-[#c44400] focus:ring-[#c44400]/20',
          className
        )}
        {...props}
      />
      {error && (
        <p className="text-xs text-[#c44400]">{error}</p>
      )}
    </div>
  );
}
