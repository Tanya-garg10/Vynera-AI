import { LucideIcon } from 'lucide-react';
import { cn } from '../../utils/cn';

interface StatCardProps {
  label: string;
  value: string | number;
  icon?: LucideIcon;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  className?: string;
}

export function StatCard({ label, value, icon: Icon, trend, className }: StatCardProps) {
  return (
    <div className={cn('flex items-center gap-4 p-4 rounded-xl bg-[#0d1210] border border-[rgba(245,240,230,0.08)]', className)}>
      {Icon && (
        <div className="shrink-0 p-2.5 rounded-lg bg-gradient-to-br from-[#c4f000]/10 to-[#8a9a7a]/10 border border-[#c4f000]/20">
          <Icon className="w-5 h-5 text-[#c4f000]" />
        </div>
      )}
      <div className="flex-1 min-w-0">
        <div className="text-xs text-[#9a958a] font-medium">{label}</div>
        <div className="mt-1 font-display text-xl font-semibold text-[#f5f0e6] tabular-nums">{value}</div>
        {trend && (
          <div className="mt-1 text-xs font-medium">
            <span className={trend.isPositive ? 'text-[#7ab800]' : 'text-[#c44400]'}>
              {trend.isPositive ? '+' : ''}{trend.value}%
            </span>
            <span className="text-[#6a6560] ml-1">vs last period</span>
          </div>
        )}
      </div>
    </div>
  );
}
