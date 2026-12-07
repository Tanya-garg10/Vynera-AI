import { cn } from '../../utils/cn';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'default' | 'success' | 'warning' | 'error' | 'info' | 'primary';
  size?: 'sm' | 'md';
  className?: string;
}

export function Badge({ children, variant = 'default', size = 'md', className }: BadgeProps) {
  const variants = {
    default: 'bg-white/[0.08] text-[#f5f0e6] border border-[rgba(245,240,230,0.08)]',
    success: 'bg-[#7ab800]/10 text-[#7ab800] border border-[#7ab800]/20',
    warning: 'bg-[#e8a800]/10 text-[#e8a800] border border-[#e8a800]/20',
    error: 'bg-[#c44400]/10 text-[#c44400] border border-[#c44400]/20',
    info: 'bg-[#4a8acc]/10 text-[#4a8acc] border border-[#4a8acc]/20',
    primary: 'bg-[#c4f000]/10 text-[#c4f000] border border-[#c4f000]/20',
  };

  const sizes = {
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-2.5 py-1 text-xs',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full font-medium',
        variants[variant],
        sizes[size],
        className
      )}
    >
      {children}
    </span>
  );
}
