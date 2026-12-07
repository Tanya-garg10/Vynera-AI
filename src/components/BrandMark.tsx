import { cn } from '../utils/cn';

export function BrandMark({
  size = 'md',
  className,
}: {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const sizes = {
    sm: 'w-7 h-7 rounded-lg text-xs',
    md: 'w-9 h-9 rounded-xl text-sm',
    lg: 'w-12 h-12 rounded-2xl text-xl',
  };

  return (
    <div
      className={cn(
        'relative flex items-center justify-center shrink-0 font-display font-bold text-[#050a08] bg-gradient-to-br from-[#c4f000] via-[#b0de00] to-[#7f9668] shadow-[0_0_24px_rgba(196,240,0,0.22)] ring-1 ring-inset ring-[#f5f0e6]/25',
        sizes[size],
        className
      )}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="w-[58%] h-[58%]"
        aria-hidden="true"
      >
        <path
          d="M4.5 5.5L11.2 19.2C11.55 19.9 12.45 19.9 12.8 19.2L19.5 5.5"
          stroke="#050a08"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="12" cy="7.5" r="2" fill="#050a08" />
      </svg>
    </div>
  );
}
