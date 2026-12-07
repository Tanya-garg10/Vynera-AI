import { cn } from '../../utils/cn';

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'animate-pulse rounded-lg bg-[rgba(245,240,230,0.06)] border border-[rgba(245,240,230,0.04)]',
        className
      )}
    />
  );
}

export function WorkspaceSkeleton() {
  return (
    <div className="min-h-screen bg-[#050a08] text-[#f5f0e6] flex">
      <div className="hidden lg:flex w-[256px] border-r border-[rgba(245,240,230,0.08)] p-4 flex-col gap-4">
        <div className="flex items-center gap-3 pb-4 border-b border-[rgba(245,240,230,0.08)]">
          <Skeleton className="w-9 h-9 rounded-xl" />
          <Skeleton className="h-5 w-28" />
        </div>
        <div className="space-y-2 pt-2">
          {Array.from({ length: 9 }).map((_, idx) => (
            <Skeleton key={idx} className="h-9 w-full rounded-lg" />
          ))}
        </div>
      </div>
      <div className="flex-1 flex flex-col">
        <div className="h-16 border-b border-[rgba(245,240,230,0.08)] px-6 flex items-center justify-between">
          <Skeleton className="h-6 w-44" />
          <Skeleton className="h-9 w-72 hidden md:block" />
          <Skeleton className="h-9 w-32" />
        </div>
        <div className="p-6 max-w-[1440px] w-full mx-auto space-y-6">
          <div className="space-y-3">
            <Skeleton className="h-10 w-80" />
            <Skeleton className="h-4 w-96" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <Skeleton key={idx} className="h-32 rounded-xl" />
            ))}
          </div>
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <Skeleton className="xl:col-span-2 h-80 rounded-xl" />
            <Skeleton className="h-80 rounded-xl" />
          </div>
        </div>
      </div>
    </div>
  );
}
