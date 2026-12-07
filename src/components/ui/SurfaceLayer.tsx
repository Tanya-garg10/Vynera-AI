import { cn } from '../../utils/cn';

interface SurfaceLayerProps {
  children: React.ReactNode;
  className?: string;
  variant?: 'default' | 'elevated' | 'card';
}

export function SurfaceLayer({ children, className, variant = 'default' }: SurfaceLayerProps) {
  const variants = {
    default: 'bg-gradient-to-b from-[#111a16] to-[#0d1210]',
    elevated: 'bg-gradient-to-b from-[#182018] to-[#111a16]',
    card: 'bg-gradient-to-br from-[#111a16] to-[#0d1210]',
  };

  return (
    <div
      className={cn(
        'border border-[rgba(245,240,230,0.08)]',
        'shadow-[0_1px_2px_rgba(0,0,0,0.3),0_4px_8px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.03)]',
        variants[variant],
        className
      )}
    >
      {children}
    </div>
  );
}
