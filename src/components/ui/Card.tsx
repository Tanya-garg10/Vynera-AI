import { cn } from '../../utils/cn';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  variant?: 'default' | 'elevated' | 'bordered';
  gradient?: boolean;
}

export function Card({ children, className, variant = 'default', gradient = false }: CardProps) {
  const variants = {
    default: 'bg-[#0d1210] border border-[rgba(245,240,230,0.08)]',
    elevated: 'bg-gradient-to-br from-[#111a16] via-[#0d1210] to-[#050a08] border border-[rgba(245,240,230,0.08)]',
    bordered: 'bg-[#0d1210] border border-[rgba(245,240,230,0.12)]',
  };

  return (
    <div
      className={cn(
        'rounded-xl p-6',
        variants[variant],
        gradient && 'bg-gradient-to-br from-[#111a16] to-[#0d1210]',
        className
      )}
    >
      {children}
    </div>
  );
}

export function CardHeader({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn('space-y-1.5 mb-4', className)}>{children}</div>;
}

export function CardTitle({ children, className }: { children: React.ReactNode; className?: string }) {
  return <h3 className={cn('font-display text-lg font-semibold text-[#f5f0e6]', className)}>{children}</h3>;
}

export function CardDescription({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={cn('text-sm text-[#9a958a]', className)}>{children}</p>;
}

export function CardContent({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn('', className)}>{children}</div>;
}

export function CardFooter({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn('mt-4 pt-4 border-t border-[rgba(245,240,230,0.08)]', className)}>{children}</div>;
}
