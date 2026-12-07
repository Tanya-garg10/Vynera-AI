import { LucideIcon } from 'lucide-react';
import { cn } from '../../utils/cn';

interface KPICardProps {
  title: string;
  value: string | number;
  trend?: {
    value: string;
    positive: boolean;
  };
  subtitle?: string;
  icon?: LucideIcon;
  variant?: 'default' | 'primary' | 'success' | 'warning' | 'error';
  onClick?: () => void;
  className?: string;
}

export function KPICard({
  title,
  value,
  trend,
  subtitle,
  icon: Icon,
  variant = 'default',
  onClick,
  className,
}: KPICardProps) {
  const variants = {
    default: 'bg-[#0d1210] border border-[rgba(245,240,230,0.08)]',
    primary: 'bg-gradient-to-br from-[#c4f000]/10 to-[#8a9a7a]/10 border border-[#c4f000]/20',
    success: 'bg-gradient-to-br from-[#7ab800]/10 to-[#7ab800]/5 border border-[#7ab800]/20',
    warning: 'bg-gradient-to-br from-[#e8a800]/10 to-[#e8a800]/5 border border-[#e8a800]/20',
    error: 'bg-gradient-to-br from-[#c44400]/10 to-[#c44400]/5 border border-[#c44400]/20',
  };

  const textColors = {
    default: 'text-[#f5f0e6]',
    primary: 'text-[#c4f000]',
    success: 'text-[#7ab800]',
    warning: 'text-[#e8a800]',
    error: 'text-[#c44400]',
  };

  return (
    <div
      onClick={onClick}
      className={cn(
        'rounded-xl p-5 transition-all duration-200 hover:border-[rgba(245,240,230,0.16)] hover:bg-white/[0.03]',
        variants[variant],
        onClick && 'cursor-pointer',
        className
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 space-y-2">
          <div className="text-xs text-[#9a958a] font-medium">{title}</div>
          <div className={cn('font-display text-2xl font-semibold tabular-nums', textColors[variant])}>
            {value}
          </div>
          {trend && (
            <div className="flex items-center gap-1.5">
              <span
                className={cn(
                  'text-xs font-medium',
                  trend.positive ? 'text-[#7ab800]' : 'text-[#c44400]'
                )}
              >
                {trend.positive ? '+' : ''}{trend.value}
              </span>
              <span className="text-xs text-[#6a6560]">vs last period</span>
            </div>
          )}
          {subtitle && (
            <div className="text-xs text-[#9a958a]">{subtitle}</div>
          )}
        </div>
        {Icon && (
          <div className="shrink-0 p-2 rounded-lg bg-white/[0.05]">
            <Icon className="w-5 h-5 text-[#9a958a]" />
          </div>
        )}
      </div>
    </div>
  );
}
